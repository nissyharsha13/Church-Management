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
}

/** Longest video treated as a Short (YouTube allows Shorts up to 3 minutes). */
export const SHORT_MAX_SEC = 180;

/** "PT1H2M3S" → 3723 */
export function isoDuration(s: string | undefined): number {
  const m = /^P(?:(\d+)D)?T?(?:(\d+)H)?(?:(\d+)M)?(?:(\d+)S)?$/.exec(s ?? "");
  if (!m) return 0;
  return (Number(m[1] ?? 0) * 86400) + (Number(m[2] ?? 0) * 3600) + (Number(m[3] ?? 0) * 60) + Number(m[4] ?? 0);
}

interface Thumbs { [size: string]: { url?: string } | undefined }
export interface ApiVideo {
  id?: string;
  snippet?: { title?: string; description?: string; publishedAt?: string; liveBroadcastContent?: string; thumbnails?: Thumbs };
  contentDetails?: { duration?: string };
  statistics?: { viewCount?: string };
  liveStreamingDetails?: { actualStartTime?: string; actualEndTime?: string; scheduledStartTime?: string };
  status?: { privacyStatus?: string };
}

/**
 * One video as the website sees it, or null when it shouldn't be shown (not public, or a scheduled stream
 * that never started and is more than 12 hours late).
 */
export function classify(v: ApiVideo, now: number): YtVideo | null {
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
  else kind = durationSec > 0 && durationSec <= SHORT_MAX_SEC ? "short" : "video";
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
  };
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
