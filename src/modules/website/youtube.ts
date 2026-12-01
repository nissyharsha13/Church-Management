import "server-only";
import { cacheLife, cacheTag } from "next/cache";
import { createClient } from "@supabase/supabase-js";
import { SUPABASE_URL } from "@/lib/supabase/config";
import { unseal } from "@/lib/youtube/crypto";
import { GOOGLE, googleClient } from "@/lib/youtube/server";
import { SITE_CHURCH } from "./data";
import { classify, type YtVideo } from "./youtubeFeed";

/*
 * The church's YouTube channel on the website (D-030): past live streams on Sermons, Shorts on Home, the live
 * stream on Live. It uses the channel the Admin connected in Settings → Live streaming (D-022), read on the
 * server with the Supabase secret key, so no extra API key is needed. Results are cached:
 *   - recent uploads (live / upcoming / latest / Shorts): refreshed every ~2 minutes (2 API units each time);
 *   - the archive (up to 200 videos): refreshed hourly (8 units).
 * Without the connection or the secret key (e.g. on a developer's computer) these return null and the pages
 * fall back to the sermons in the app.
 */

const KEY = () => process.env.SUPABASE_SECRET_KEY || process.env.SUPABASE_SERVICE_ROLE_KEY || "";

async function connection(): Promise<{ channelId: string; token: string } | null> {
  const secret = process.env.AUTH_SECRET, client = googleClient();
  if (!SUPABASE_URL || !KEY() || !secret || !client) { console.warn("YouTube feed: server settings missing (Supabase secret key, AUTH_SECRET or Google client)"); return null; }
  const sb = createClient(SUPABASE_URL, KEY(), { auth: { persistSession: false, autoRefreshToken: false } });
  const { data: church } = await sb.from("churches").select("id").eq("slug", SITE_CHURCH).maybeSingle();
  if (!church) return null;
  const { data: row } = await sb.from("church_youtube").select("sealed, channel").eq("church_id", church.id).maybeSingle();
  const channelId = (row?.channel as { id?: string } | null)?.id;
  const sealed = row ? await unseal<{ refreshToken: string }>(row.sealed as string, secret) : null;
  if (!channelId || !sealed?.refreshToken) { console.warn("YouTube feed: no YouTube channel connected (Settings → Live streaming)"); return null; }
  const res = await fetch(GOOGLE.tokenUrl, {
    method: "POST",
    headers: { "content-type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({ client_id: client.id, client_secret: client.secret, grant_type: "refresh_token", refresh_token: sealed.refreshToken }),
  });
  const t = await res.json().catch(() => ({}));
  if (!res.ok || !t.access_token) { console.warn(`YouTube feed: Google refused the connection (${t.error ?? res.status}); reconnect YouTube in Settings`); return null; }
  return { channelId, token: t.access_token as string };
}

async function api<T>(token: string, path: string, query: Record<string, string>): Promise<T> {
  const res = await fetch(`${GOOGLE.api}/${path}?${new URLSearchParams(query)}`, { headers: { authorization: `Bearer ${token}` } });
  if (!res.ok) throw new Error(`YouTube ${path} ${res.status}`);
  return res.json() as Promise<T>;
}

interface ListPage { items?: { contentDetails?: { videoId?: string } }[]; nextPageToken?: string }

/** Video ids from the channel's uploads list (newest first), then their details. */
async function load(pages: number): Promise<YtVideo[] | null> {
  try {
    const c = await connection();
    if (!c) return null;
    const uploads = `UU${c.channelId.slice(2)}`;
    const ids: string[] = [];
    let pageToken = "";
    for (let i = 0; i < pages; i++) {
      const page = await api<ListPage>(c.token, "playlistItems", { part: "contentDetails", playlistId: uploads, maxResults: "50", ...(pageToken ? { pageToken } : {}) });
      for (const it of page.items ?? []) if (it.contentDetails?.videoId) ids.push(it.contentDetails.videoId);
      if (!page.nextPageToken) break;
      pageToken = page.nextPageToken;
    }
    const now = Date.now();
    const videos: YtVideo[] = [];
    for (let i = 0; i < ids.length; i += 50) {
      const r = await api<{ items?: Parameters<typeof classify>[0][] }>(c.token, "videos", {
        part: "snippet,contentDetails,statistics,liveStreamingDetails,status", id: ids.slice(i, i + 50).join(","), maxResults: "50",
      });
      for (const item of r.items ?? []) {
        const v = classify(item, now);
        if (v) videos.push(v);
      }
    }
    console.info(`YouTube feed: ${videos.length} public videos from channel ${c.channelId}`);
    return videos;
  } catch (e) {
    console.error("YouTube feed:", e instanceof Error ? e.message : e);
    return null;
  }
}

/** The 50 newest uploads: what is live or scheduled, the latest sermon, the latest Shorts. */
export async function getRecentVideos(): Promise<YtVideo[] | null> {
  "use cache";
  cacheTag("youtube");
  cacheLife({ stale: 60, revalidate: 120, expire: 3600 });
  return load(1);
}

/** Up to 200 uploads: the sermon archive and the most watched Shorts. */
export async function getArchiveVideos(): Promise<YtVideo[] | null> {
  "use cache";
  cacheTag("youtube");
  cacheLife({ stale: 300, revalidate: 3600, expire: 86400 });
  return load(4);
}

/** Recent and archive together, newest first, without duplicates. */
export async function getAllVideos(): Promise<YtVideo[] | null> {
  const [recent, archive] = await Promise.all([getRecentVideos(), getArchiveVideos()]);
  if (!recent && !archive) return null;
  const seen = new Set<string>();
  return [...(recent ?? []), ...(archive ?? [])].filter((v) => !seen.has(v.id) && seen.add(v.id))
    .sort((a, b) => (b.startedAt || b.publishedAt).localeCompare(a.startedAt || a.publishedAt));
}
