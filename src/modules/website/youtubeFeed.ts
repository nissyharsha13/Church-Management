/**
 * Turning YouTube Data API video resources into what the website shows (D-030). Pure functions (no network),
 * shared by the server feed and the unit tests.
 */

export type YtKind = "live" | "upcoming" | "stream" | "short" | "video";

export interface YtVideo {
  id: string;
  title: string;
  description: string;
  /** ISO time it was published */
  publishedAt: string;
  /** ISO time the live stream started / is scheduled ("" for ordinary videos) */
  startedAt: string;
  scheduledAt: string;
  thumbnail: string;
  durationSec: number;
  views: number;
  kind: YtKind;
  /** The channel it came from (several channels can feed the Shorts, D-033) */
  channelId: string;
  channelTitle: string;
}

/**
 * Longest video treated as a Short. YouTube doesn't mark Shorts in its API; Shorts can be up to 3 minutes, and
 * the church counts clips up to 5 minutes by default (D-033; set in the Website tab).
 */
export const SHORT_MAX_SEC = 300;

/** "PT1H2M3S" → 3723 */
export function isoDuration(s: string | undefined): number {
  const m = /^P(?:(\d+)D)?T?(?:(\d+)H)?(?:(\d+)M)?(?:(\d+)S)?$/.exec(s ?? "");
  if (!m) return 0;
  return (Number(m[1] ?? 0) * 86400) + (Number(m[2] ?? 0) * 3600) + (Number(m[3] ?? 0) * 60) + Number(m[4] ?? 0);
}

interface Thumbs { [size: string]: { url?: string } | undefined }
export interface ApiVideo {
  id?: string;
  snippet?: { channelId?: string; channelTitle?: string; title?: string; description?: string; publishedAt?: string; liveBroadcastContent?: string; thumbnails?: Thumbs };
  contentDetails?: { duration?: string };
  statistics?: { viewCount?: string };
  liveStreamingDetails?: { actualStartTime?: string; actualEndTime?: string; scheduledStartTime?: string };
  status?: { privacyStatus?: string };
}

/**
 * One video as the website sees it, or null when it shouldn't be shown (not public, or a scheduled stream
 * that never started and is more than 12 hours late).
 */
export function classify(v: ApiVideo, now: number, shortMaxSec = SHORT_MAX_SEC): YtVideo | null {
  if (!v.id || !v.snippet) return null;
  if (v.status?.privacyStatus && v.status.privacyStatus !== "public") return null;
  const live = v.liveStreamingDetails;
  const durationSec = isoDuration(v.contentDetails?.duration);
  const state = v.snippet.liveBroadcastContent;
  let kind: YtKind;
  if (state === "live") kind = "live";
  else if (state === "upcoming") {
    const at = Date.parse(live?.scheduledStartTime ?? "");
    if (!Number.isNaN(at) && at < now - 12 * 3600_000) return null;
    kind = "upcoming";
  } else if (live?.actualStartTime) kind = "stream";
  else kind = durationSec > 0 && durationSec <= shortMaxSec ? "short" : "video";
  const t = v.snippet.thumbnails ?? {};
  return {
    id: v.id,
    title: v.snippet.title ?? "",
    description: v.snippet.description ?? "",
    publishedAt: v.snippet.publishedAt ?? "",
    startedAt: live?.actualStartTime ?? "",
    scheduledAt: live?.scheduledStartTime ?? "",
    thumbnail: t.maxres?.url || t.standard?.url || t.high?.url || t.medium?.url || t.default?.url || `https://i.ytimg.com/vi/${v.id}/hqdefault.jpg`,
    durationSec,
    views: Number(v.statistics?.viewCount ?? 0),
    kind,
    channelId: v.snippet.channelId ?? "",
    channelTitle: v.snippet.channelTitle ?? "",
  };
}

/** Re-sorts ordinary videos and Shorts by the church's own length limit (streams are never Shorts). */
export function applyShortLimit(videos: YtVideo[], shortMaxSec: number): YtVideo[] {
  return videos.map((v) => {
    if (v.kind !== "short" && v.kind !== "video") return v;
    const kind: YtKind = v.durationSec > 0 && v.durationSec <= shortMaxSec ? "short" : "video";
    return kind === v.kind ? v : { ...v, kind };
  });
}

/** Several channels' videos as one list: newest first, each video once. */
export function mergeVideos(lists: (YtVideo[] | null | undefined)[]): YtVideo[] {
  const seen = new Set<string>();
  return lists.flatMap((l) => l ?? []).filter((v) => !seen.has(v.id) && seen.add(v.id))
    .sort((a, b) => (b.startedAt || b.publishedAt).localeCompare(a.startedAt || a.publishedAt));
}

/** A channel as typed in the app: "@handle", a youtube.com link (/@handle, /channel/UC…), or a "UC…" id. */
export type ChannelRef = { id: string } | { handle: string };
export function channelRef(input: string): ChannelRef | null {
  const s = input.trim();
  if (!s) return null;
  if (/^UC[\w-]{22}$/.test(s)) return { id: s };
  if (/^@[\w.-]{3,100}$/.test(s)) return { handle: s };
  let u: URL;
  try { u = new URL(/^https?:\/\//i.test(s) ? s : `https://${s}`); } catch { return null; }
  if (!/^(www\.|m\.)?youtube\.com$/i.test(u.hostname)) return null;
  const id = /^\/channel\/(UC[\w-]{22})/.exec(u.pathname)?.[1];
  if (id) return { id };
  const handle = /^\/(@[\w.-]{3,100})/.exec(decodeURIComponent(u.pathname))?.[1];
  return handle ? { handle } : null;
}

/** A video id from a watch / Shorts / youtu.be / live / embed link, or the id itself. */
export function videoIdFrom(input: string): string | null {
  const s = input.trim();
  if (/^[\w-]{11}$/.test(s)) return s;
  const m = /(?:youtube\.com\/(?:watch\?(?:.*&)?v=|shorts\/|live\/|embed\/)|youtu\.be\/)([\w-]{11})/i.exec(s);
  return m ? m[1] : null;
}

/** The website's YouTube settings (Website tab → Whole website, D-033). */
export interface YouTubeConfig {
  /** The main channel (link, @handle or id): Sermons, Live, the Home featured video. "" = the connected channel */
  main: string;
  /** More channels whose Shorts are shown */
  shortsChannels: string[];
  shortsMode: string;
  shortsCount: number;
  shortMaxSec: number;
  /** How often the Shorts are fetched again, in seconds */
  shortsRefreshSec: number;
  /** Video fixed in the Home featured slot ("" = automatic) */
  featuredPin: string;
  /** Video fixed in each Shorts slot, by position ("" = automatic) */
  shortsPins: string[];
}

export const SHORTS_COUNTS = [4, 6, 8, 12];
export const SHORT_MAX_MINUTES = [1, 2, 3, 5, 10];
export const SHORTS_REFRESH_MINUTES = [30, 60, 120, 360, 720, 1440];

const pick = (v: number, allowed: number[], fallback: number) => (allowed.includes(v) ? v : fallback);

/** Pins are stored one per slot, separated by commas ("" for an automatic slot). */
export const parsePins = (s: string) => (s ?? "").split(",").map((x) => (/^[\w-]{11}$/.test(x.trim()) ? x.trim() : ""));
export const joinPins = (pins: string[]) => pins.join(",").replace(/,+$/, "");

export function youtubeConfig(text: (field: string) => string): YouTubeConfig {
  return {
    main: text("youtube").trim(),
    shortsChannels: text("shortsChannels").split(/[\n,]+/).map((x) => x.trim()).filter(Boolean).slice(0, 10),
    shortsMode: ["latest", "popular", "off"].includes(text("shortsMode")) ? text("shortsMode") : "latest",
    shortsCount: pick(Number(text("shortsCount")), SHORTS_COUNTS, 6),
    shortMaxSec: pick(Number(text("shortMaxMinutes")), SHORT_MAX_MINUTES, 5) * 60,
    shortsRefreshSec: pick(Number(text("shortsRefresh")), SHORTS_REFRESH_MINUTES, 60) * 60,
    featuredPin: videoIdFrom(text("featuredPin")) ?? "",
    shortsPins: parsePins(text("shortsPins")),
  };
}

/**
 * The Shorts row: slots with a pinned video show it (when YouTube still has it); the other slots take the
 * next Shorts in order, skipping any that are pinned elsewhere.
 */
export function fillSlots(dynamic: YtVideo[], pins: string[], count: number, pinned: Map<string, YtVideo>): YtVideo[] {
  const fixed = new Set(pins.filter((id) => id && pinned.has(id)));
  const rest = dynamic.filter((v) => !fixed.has(v.id));
  const out: YtVideo[] = [];
  for (let i = 0; i < count; i++) {
    const p = pins[i] ? pinned.get(pins[i]) : undefined;
    const v = p ?? rest.shift();
    if (v) out.push(v);
  }
  return out;
}

/** Shorts for the Home page: newest first, or most watched. */
export function pickShorts(videos: YtVideo[], mode: string, count: number): YtVideo[] {
  if (mode === "off") return [];
  const shorts = videos.filter((v) => v.kind === "short");
  const sorted = mode === "popular" ? [...shorts].sort((a, b) => b.views - a.views) : shorts;
  return sorted.slice(0, Math.max(0, count));
}

/** Past sermons: recorded live streams (newest first); ordinary long videos when the channel has no streams. */
export function pastSermons(videos: YtVideo[]): YtVideo[] {
  const streams = videos.filter((v) => v.kind === "stream");
  return streams.length ? streams : videos.filter((v) => v.kind === "video");
}

/** What the Live page shows: the live stream, else the next scheduled one, else nothing. */
export function liveNow(videos: YtVideo[]): YtVideo | null {
  return videos.find((v) => v.kind === "live")
    ?? [...videos].filter((v) => v.kind === "upcoming").sort((a, b) => a.scheduledAt.localeCompare(b.scheduledAt))[0]
    ?? null;
}

/** "1:02:03" / "4:05" */
export function formatDuration(sec: number): string {
  if (!sec) return "";
  const h = Math.floor(sec / 3600), m = Math.floor((sec % 3600) / 60), s = sec % 60;
  return h ? `${h}:${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}` : `${m}:${String(s).padStart(2, "0")}`;
}

/** "1.2K views" */
export function formatViews(n: number): string {
  if (n >= 1_000_000) return `${(n / 1_000_000).toFixed(n >= 10_000_000 ? 0 : 1).replace(/\.0$/, "")}M views`;
  if (n >= 1_000) return `${(n / 1_000).toFixed(n >= 10_000 ? 0 : 1).replace(/\.0$/, "")}K views`;
  return n === 1 ? "1 view" : `${n} views`;
}

/**
 * An ISO time shown in the church's time zone: "Sunday, 30 November 2026" and "10:32 AM".
 * Deterministic for a given input (no clock), so it is safe in prerendered pages.
 */
export function churchTime(iso: string, timeZone = "Asia/Kolkata"): { day: string; time: string } | null {
  const d = new Date(iso);
  if (!iso || Number.isNaN(d.getTime())) return null;
  return {
    day: new Intl.DateTimeFormat("en-IN", { timeZone, weekday: "long", day: "numeric", month: "long", year: "numeric" }).format(d),
    time: new Intl.DateTimeFormat("en-IN", { timeZone, hour: "numeric", minute: "2-digit", hour12: true }).format(d).replace(/\s?(am|pm)$/i, (x) => ` ${x.trim().toUpperCase()}`),
  };
}
