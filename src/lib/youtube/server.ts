import "server-only";
import { headers } from "next/headers";
import { authSecret } from "@/lib/auth/secret";
import { permissionsFor } from "@/lib/session/roles";
import { serverSupabase } from "@/lib/supabase/server";
import { seal, unseal } from "./crypto";

/**
 * YouTube Data API v3 access for the church channel.
 * Google endpoints are overridable so tests can run against a local mock.
 * See docs/STREAMING-SETUP.md and docs/DECISIONS.md D-016, D-022.
 */
export const GOOGLE = {
  authUrl: process.env.GOOGLE_OAUTH_BASE || "https://accounts.google.com/o/oauth2/v2/auth",
  tokenUrl: process.env.GOOGLE_TOKEN_URL || "https://oauth2.googleapis.com/token",
  revokeUrl: process.env.GOOGLE_REVOKE_URL || "https://oauth2.googleapis.com/revoke",
  api: process.env.YOUTUBE_API_BASE || "https://www.googleapis.com/youtube/v3",
  scope: "https://www.googleapis.com/auth/youtube",
};

export function googleClient() {
  const id = process.env.GOOGLE_CLIENT_ID;
  const secret = process.env.GOOGLE_CLIENT_SECRET;
  return id && secret ? { id, secret } : null;
}

/** Before D-022 the connection lived in this cookie (one browser). Read once to move it to the church. */
export const LEGACY_COOKIE = "cm_youtube";

export interface YouTubeSession {
  churchId: string;
  refreshToken: string;
  accessToken?: string;
  /** ms epoch */
  expiresAt?: number;
  channel: { id: string; title: string; thumbnail: string; url: string };
  /** The reusable stream (permanent key) created for this channel */
  streamId?: string;
}

export class YouTubeError extends Error {
  constructor(message: string, public status = 500, public code = "youtube_error") {
    super(message);
  }
}

/** Who is calling and for which church (the signed-in member, RLS applies to every read/write). */
export interface ChurchContext { sb: Awaited<ReturnType<typeof serverSupabase>>; userId: string; churchId: string; roles: string[]; admin: boolean; live: boolean }

export async function churchContext(): Promise<ChurchContext> {
  const sb = await serverSupabase();
  const { data } = await sb.auth.getClaims();
  const userId = data?.claims?.sub;
  if (!userId) throw new YouTubeError("Sign in first", 401, "signed_out");
  const { data: rows } = await sb.from("user_roles").select("church_id, role").eq("user_id", userId);
  if (!rows?.length) throw new YouTubeError("You're not on a church team", 403, "forbidden");
  const wanted = (await headers()).get("x-church-id");
  const churchId = rows.some((r) => r.church_id === wanted) ? wanted! : (rows[0].church_id as string);
  const roles = rows.filter((r) => r.church_id === churchId).map((r) => r.role as string);
  const p = permissionsFor(roles);
  return { sb, userId, churchId, roles, admin: p.admin, live: p.live };
}

/** Access tokens are kept in memory per server instance (refreshed from the stored refresh token). */
const tokenCache = new Map<string, { refreshToken: string; accessToken: string; expiresAt: number }>();

/** The church's YouTube connection, or null when none (or when this member may not use it). */
export async function readSession(ctx: ChurchContext): Promise<YouTubeSession | null> {
  const secret = authSecret();
  if (!secret) return null;
  const { data: row } = await ctx.sb.from("church_youtube").select("sealed, channel, stream_id").eq("church_id", ctx.churchId).maybeSingle();
  if (!row) return null;
  const sealed = await unseal<{ refreshToken: string }>(row.sealed as string, secret);
  if (!sealed?.refreshToken) return null;
  const cached = tokenCache.get(ctx.churchId);
  const fresh = cached?.refreshToken === sealed.refreshToken ? cached : undefined;
  return {
    churchId: ctx.churchId,
    refreshToken: sealed.refreshToken,
    accessToken: fresh?.accessToken,
    expiresAt: fresh?.expiresAt,
    channel: row.channel as YouTubeSession["channel"],
    streamId: (row.stream_id as string | null) ?? undefined,
  };
}

/** Admin: save (or with null, remove) the church's connection. */
export async function writeSession(ctx: ChurchContext, s: YouTubeSession | null) {
  if (!ctx.admin) throw new YouTubeError("Only the Admin can connect or disconnect YouTube", 403, "admin_only");
  tokenCache.delete(ctx.churchId);
  if (!s) {
    const { error } = await ctx.sb.from("church_youtube").delete().eq("church_id", ctx.churchId);
    if (error) throw new YouTubeError(error.message, 500);
    return;
  }
  const secret = authSecret();
  if (!secret) throw new YouTubeError("AUTH_SECRET missing", 503, "not_configured");
  const { error } = await ctx.sb.from("church_youtube").upsert({
    church_id: ctx.churchId,
    sealed: await seal({ refreshToken: s.refreshToken }, secret),
    channel: s.channel,
    stream_id: s.streamId ?? null,
    connected_by: ctx.userId,
    updated_at: new Date().toISOString(),
  });
  if (error) throw new YouTubeError(error.message, 500);
}

/** Remember the permanent stream (anyone who runs live may create it). */
export async function saveStreamId(ctx: ChurchContext, streamId: string) {
  const { error } = await ctx.sb.rpc("set_youtube_stream", { p_church: ctx.churchId, p_stream_id: streamId });
  if (error) console.error("set_youtube_stream failed:", error.message);
}

/** Exchange an auth code or refresh token at Google's token endpoint. */
export async function tokenRequest(params: Record<string, string>) {
  const client = googleClient();
  if (!client) throw new YouTubeError("Google client not configured", 503, "not_configured");
  const res = await fetch(GOOGLE.tokenUrl, {
    method: "POST",
    headers: { "content-type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({ client_id: client.id, client_secret: client.secret, ...params }),
    cache: "no-store",
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    const reconnect = data.error === "invalid_grant";
    throw new YouTubeError(data.error_description || data.error || "token request failed", reconnect ? 401 : 502, reconnect ? "reconnect" : "token_failed");
  }
  return data as { access_token: string; expires_in: number; refresh_token?: string };
}

/** A valid access token, refreshing when needed. */
async function accessToken(s: YouTubeSession): Promise<string> {
  if (s.accessToken && s.expiresAt && s.expiresAt - Date.now() > 60_000) return s.accessToken;
  const t = await tokenRequest({ grant_type: "refresh_token", refresh_token: s.refreshToken });
  s.accessToken = t.access_token;
  s.expiresAt = Date.now() + t.expires_in * 1000;
  if (s.churchId) tokenCache.set(s.churchId, { refreshToken: s.refreshToken, accessToken: s.accessToken, expiresAt: s.expiresAt });
  return s.accessToken;
}

/** Call the YouTube Data API as the connected channel. */
export async function yt<T = Record<string, unknown>>(
  s: YouTubeSession,
  path: string,
  init: { method?: string; query?: Record<string, string>; body?: unknown } = {},
): Promise<T> {
  const token = await accessToken(s);
  const url = `${GOOGLE.api}/${path}${init.query ? `?${new URLSearchParams(init.query)}` : ""}`;
  const res = await fetch(url, {
    method: init.method ?? "GET",
    headers: { authorization: `Bearer ${token}`, ...(init.body ? { "content-type": "application/json" } : {}) },
    body: init.body ? JSON.stringify(init.body) : undefined,
    cache: "no-store",
  });
  if (res.status === 204) return {} as T;
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    const reason: string = data?.error?.errors?.[0]?.reason ?? "";
    const message: string = data?.error?.message ?? `YouTube API ${res.status}`;
    const code = reason === "liveStreamingNotEnabled" ? "live_not_enabled"
      : reason === "quotaExceeded" ? "quota"
      : res.status === 401 ? "reconnect"
      : reason || "youtube_error";
    throw new YouTubeError(message, res.status, code);
  }
  return data as T;
}

/** YouTube rejects "<" and ">" in titles/descriptions; titles max 100 chars. */
export function cleanTitle(s: string) {
  return s.replace(/[<>]/g, "").trim().slice(0, 100) || "Live";
}
export function cleanDescription(s: string) {
  return s.replace(/[<>]/g, "").slice(0, 4900);
}

/** The church's connection for a member who may run a live service. */
export async function requireSession(): Promise<YouTubeSession & { ctx: ChurchContext }> {
  const ctx = await churchContext();
  if (!ctx.live) throw new YouTubeError("Your role can't use the YouTube connection", 403, "forbidden");
  const s = await readSession(ctx);
  if (!s) throw new YouTubeError("YouTube is not connected", 409, "not_connected");
  return Object.assign(s, { ctx });
}

export function errorResponse(e: unknown) {
  const err = e instanceof YouTubeError ? e : new YouTubeError((e as Error)?.message ?? "error");
  if (!(e instanceof YouTubeError)) console.error("youtube route failed:", e);
  return Response.json({ error: err.code, message: err.message }, { status: err.status });
}
