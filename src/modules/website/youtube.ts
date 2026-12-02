import "server-only";
import { cacheLife, cacheTag } from "next/cache";
import { createClient } from "@supabase/supabase-js";
import { SUPABASE_URL } from "@/lib/supabase/config";
import { unseal } from "@/lib/youtube/crypto";
import { GOOGLE, googleClient } from "@/lib/youtube/server";
import { SITE_CHURCH } from "./data";
import type { SiteData } from "./types";
import { pageText } from "./ui";
import {
  applyShortLimit, channelRef, classify, fillSlots, liveNow, mergeVideos, pastSermons, pickShorts, youtubeConfig,
  type ApiVideo, type YouTubeConfig, type YtVideo,
} from "./youtubeFeed";

/*
 * YouTube on the website (D-030, D-033). Public videos only, so no channel owner needs to sign in:
 *   - with YOUTUBE_API_KEY (a Google Cloud key for the YouTube Data API) the website reads any public channel;
 *   - without it, it borrows the connection made in Settings → Live streaming, which can read public channels too.
 * Channels:
 *   - the main channel (Website → Whole website → YouTube link, else the connected one): Sermons, Live, Home;
 *   - Shorts: the connected channel, the main channel and the extra channels listed in the Website tab.
 * Cached (each call counts against YouTube's 10,000 free units a day):
 *   - the main channel's newest 50 uploads, every ~2 minutes, so a live service shows up quickly (2 units);
 *   - its archive of up to 200 uploads, hourly (8 units);
 *   - each Shorts channel's 200 uploads, as often as the Website tab says (default hourly, 8 units each).
 * Without a key or connection (e.g. on a developer's computer) these return null and the pages fall back to the
 * sermons in the app.
 */

const SECRET = () => process.env.SUPABASE_SECRET_KEY || process.env.SUPABASE_SERVICE_ROLE_KEY || "";

type Access = { key: string } | { token: string };

/** The API key, else a fresh access token from the connected channel. */
async function access(): Promise<Access | null> {
  const key = process.env.YOUTUBE_API_KEY?.trim();
  if (key) return { key };
  const secret = process.env.AUTH_SECRET, client = googleClient();
  if (!SUPABASE_URL || !SECRET() || !secret || !client) { console.warn("YouTube feed: no YOUTUBE_API_KEY and no server settings for the connection"); return null; }
  const sb = createClient(SUPABASE_URL, SECRET(), { auth: { persistSession: false, autoRefreshToken: false } });
  const { data: church } = await sb.from("churches").select("id").eq("slug", SITE_CHURCH).maybeSingle();
  if (!church) return null;
  const { data: row } = await sb.from("church_youtube").select("sealed").eq("church_id", church.id).maybeSingle();
  const sealed = row ? await unseal<{ refreshToken: string }>(row.sealed as string, secret) : null;
  if (!sealed?.refreshToken) { console.warn("YouTube feed: no YOUTUBE_API_KEY and no YouTube connection (Settings → Live streaming)"); return null; }
  const res = await fetch(GOOGLE.tokenUrl, {
    method: "POST",
    headers: { "content-type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({ client_id: client.id, client_secret: client.secret, grant_type: "refresh_token", refresh_token: sealed.refreshToken }),
  });
  const t = await res.json().catch(() => ({}));
  if (!res.ok || !t.access_token) { console.warn(`YouTube feed: Google refused the connection (${t.error ?? res.status})`); return null; }
  return { token: t.access_token as string };
}

async function api<T>(a: Access, path: string, query: Record<string, string>): Promise<T> {
  const q = new URLSearchParams("key" in a ? { ...query, key: a.key } : query);
  const res = await fetch(`${GOOGLE.api}/${path}?${q}`, "token" in a ? { headers: { authorization: `Bearer ${a.token}` } } : {});
  if (!res.ok) throw new Error(`YouTube ${path} ${res.status}`);
  return res.json() as Promise<T>;
}

const VIDEO_PARTS = "snippet,contentDetails,statistics,liveStreamingDetails,status";

async function details(a: Access, ids: string[]): Promise<YtVideo[]> {
  const now = Date.now();
  const out: YtVideo[] = [];
  for (let i = 0; i < ids.length; i += 50) {
    const r = await api<{ items?: ApiVideo[] }>(a, "videos", { part: VIDEO_PARTS, id: ids.slice(i, i + 50).join(","), maxResults: "50" });
    for (const item of r.items ?? []) {
      const v = classify(item, now);
      if (v) out.push(v);
    }
  }
  return out;
}

/** "@handle", a channel link or a "UC…" id → the channel's id. Cached for a day (1 unit). */
export async function resolveChannel(input: string): Promise<string | null> {
  "use cache";
  cacheTag("youtube");
  const ref = channelRef(input);
  if (!ref) { cacheLife("days"); return null; }
  if ("id" in ref) { cacheLife("max"); return ref.id; }
  try {
    const a = await access();
    if (!a) { cacheLife("minutes"); return null; }
    const r = await api<{ items?: { id?: string }[] }>(a, "channels", { part: "id", forHandle: ref.handle });
    cacheLife("days");
    return r.items?.[0]?.id ?? null;
  } catch (e) {
    console.error("YouTube channel:", e instanceof Error ? e.message : e);
    cacheLife("minutes");
    return null;
  }
}

/** A channel's newest uploads (50 per page), with their details. */
async function channelVideos(channelId: string, pages: number): Promise<YtVideo[] | null> {
  try {
    const a = await access();
    if (!a) return null;
    const ids: string[] = [];
    let pageToken = "";
    for (let i = 0; i < pages; i++) {
      const page = await api<{ items?: { contentDetails?: { videoId?: string } }[]; nextPageToken?: string }>(a, "playlistItems", {
        part: "contentDetails", playlistId: `UU${channelId.slice(2)}`, maxResults: "50", ...(pageToken ? { pageToken } : {}),
      });
      for (const it of page.items ?? []) if (it.contentDetails?.videoId) ids.push(it.contentDetails.videoId);
      if (!page.nextPageToken) break;
      pageToken = page.nextPageToken;
    }
    const videos = await details(a, ids);
    console.info(`YouTube feed: ${videos.length} public videos from channel ${channelId}`);
    return videos;
  } catch (e) {
    console.error("YouTube feed:", e instanceof Error ? e.message : e);
    return null;
  }
}

/** The main channel's 50 newest uploads: what is live or scheduled, the latest sermon. */
async function recentVideos(channelId: string): Promise<YtVideo[] | null> {
  "use cache";
  cacheTag("youtube");
  cacheLife({ stale: 60, revalidate: 120, expire: 3600 });
  return channelVideos(channelId, 1);
}

/** Up to 200 uploads: the sermon archive. */
async function archiveVideos(channelId: string): Promise<YtVideo[] | null> {
  "use cache";
  cacheTag("youtube");
  cacheLife({ stale: 300, revalidate: 3600, expire: 86400 });
  return channelVideos(channelId, 4);
}

/** A Shorts channel's 200 newest uploads, fetched again every `refreshSec` (set in the Website tab). */
async function shortsSource(channelId: string, refreshSec: number): Promise<YtVideo[] | null> {
  "use cache";
  cacheTag("youtube");
  cacheLife({ stale: 300, revalidate: refreshSec, expire: Math.max(refreshSec * 6, 86400) });
  return channelVideos(channelId, 4);
}

/** Pinned videos (any public video, from any channel). Cached hourly (1 unit per 50). */
async function videosById(ids: string[]): Promise<YtVideo[]> {
  "use cache";
  cacheTag("youtube");
  cacheLife({ stale: 300, revalidate: 3600, expire: 86400 });
  if (!ids.length) return [];
  try {
    const a = await access();
    return a ? await details(a, ids) : [];
  } catch (e) {
    console.error("YouTube videos:", e instanceof Error ? e.message : e);
    return [];
  }
}

/** The website's YouTube settings from its (published or draft) text. */
export const siteYouTube = (site: SiteData): YouTubeConfig => youtubeConfig(pageText(site, "site").text);

/** The main channel's id: the channel set in the Website tab, else the connected one. */
async function mainChannel(site: SiteData, cfg: YouTubeConfig): Promise<string | null> {
  return (cfg.main && await resolveChannel(cfg.main)) || site.church.youtube?.id || null;
}

/** Shorts channels: the connected channel, the main channel and the extra ones, each once. */
async function shortsChannels(site: SiteData, cfg: YouTubeConfig, main: string | null): Promise<string[]> {
  const extra = await Promise.all(cfg.shortsChannels.map((c) => resolveChannel(c)));
  return [...new Set([site.church.youtube?.id, main, ...extra].filter((x): x is string => !!x))];
}

export interface SiteVideos {
  /** The main channel's videos, newest first (null when YouTube can't be read) */
  videos: YtVideo[] | null;
  /** Home: the live stream, else the pinned video, else the next scheduled stream, else the latest sermon */
  featured: YtVideo | null;
  /** True when the featured video is the one fixed in the Website tab */
  featuredPinned?: boolean;
  /** Home: the Shorts row, pinned slots included */
  shorts: YtVideo[];
}

/**
 * Everything a page shows from YouTube. `archive` adds the 200-video archive (Sermons, Home); `shorts` adds the
 * Shorts row and the featured video's pin (Home).
 */
export async function getSiteVideos(site: SiteData, want: { archive?: boolean; shorts?: boolean } = {}): Promise<SiteVideos> {
  const cfg = siteYouTube(site);
  const main = await mainChannel(site, cfg);
  const [recent, archive] = await Promise.all([
    main ? recentVideos(main) : null,
    main && want.archive ? archiveVideos(main) : null,
  ]);
  const videos = recent || archive ? applyShortLimit(mergeVideos([recent, archive]), cfg.shortMaxSec) : null;
  if (!want.shorts) return { videos, featured: null, shorts: [] };

  const sources = await shortsChannels(site, cfg, main);
  const lists = cfg.shortsMode === "off" ? [] : await Promise.all(sources.map((id) => shortsSource(id, cfg.shortsRefreshSec)));
  const pool = applyShortLimit(mergeVideos(lists), cfg.shortMaxSec);
  const pinIds = [...new Set([cfg.featuredPin, ...cfg.shortsPins.slice(0, cfg.shortsCount)].filter(Boolean))].sort();
  const known = new Map([...(videos ?? []), ...pool].map((v) => [v.id, v]));
  const missing = pinIds.filter((id) => !known.has(id));
  for (const v of missing.length ? await videosById(missing) : []) known.set(v.id, v);
  const pinned = new Map(pinIds.filter((id) => known.has(id)).map((id) => [id, known.get(id)!]));

  const dynamic = pickShorts(pool, cfg.shortsMode, cfg.shortsCount + cfg.shortsPins.length);
  const shorts = cfg.shortsMode === "off" ? [] : fillSlots(dynamic, cfg.shortsPins, cfg.shortsCount, pinned);
  const live = videos?.find((v) => v.kind === "live");
  const pin = live ? undefined : pinned.get(cfg.featuredPin);
  const featured = live ?? pin ?? (videos ? liveNow(videos) ?? pastSermons(videos)[0] ?? null : null);
  return { videos, featured, featuredPinned: !!pin, shorts };
}

/** For the Website tab's pickers: the main channel's sermons and every Shorts channel's Shorts (cached feeds). */
export async function pickerVideos(site: SiteData): Promise<{ sermons: YtVideo[]; shorts: YtVideo[]; channels: number } | null> {
  const cfg = siteYouTube(site);
  const main = await mainChannel(site, cfg);
  const sources = await shortsChannels(site, cfg, main);
  const [recent, archive, ...lists] = await Promise.all([
    main ? recentVideos(main) : null, main ? archiveVideos(main) : null, ...sources.map((id) => shortsSource(id, cfg.shortsRefreshSec)),
  ]);
  if (!recent && !archive && lists.every((l) => !l)) return null;
  const all = applyShortLimit(mergeVideos([recent, archive, ...lists]), cfg.shortMaxSec);
  return {
    sermons: all.filter((v) => v.kind === "stream" || v.kind === "video").slice(0, 100),
    shorts: all.filter((v) => v.kind === "short").slice(0, 100),
    channels: sources.length,
  };
}
