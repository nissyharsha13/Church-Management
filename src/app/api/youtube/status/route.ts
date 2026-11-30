import { cookies } from "next/headers";
import { connection } from "next/server";
import { authSecret } from "@/lib/auth/secret";
import { unseal } from "@/lib/youtube/crypto";
import { churchContext, errorResponse, googleClient, LEGACY_COOKIE, readSession, writeSession, type YouTubeSession } from "@/lib/youtube/server";

/** Is the Google client configured, which channel the church has connected, and may this member manage it? */
export async function GET() {
  await connection(); // per request (who is asking), never prerendered
  try {
    const ctx = await churchContext();
    let s = ctx.live ? await readSession(ctx) : null;
    // One-time move: a channel connected in this browser before D-022 becomes the church's connection.
    if (!s && ctx.admin) s = await adoptLegacyCookie(ctx);
    return Response.json({ configured: !!googleClient(), connected: !!s, channel: s?.channel ?? null, canManage: ctx.admin, canUse: ctx.live });
  } catch (e) {
    return errorResponse(e);
  }
}

async function adoptLegacyCookie(ctx: Awaited<ReturnType<typeof churchContext>>) {
  const secret = authSecret();
  const jar = await cookies();
  const raw = jar.get(LEGACY_COOKIE)?.value;
  if (!secret || !raw) return null;
  const old = await unseal<Omit<YouTubeSession, "churchId">>(raw, secret);
  jar.delete({ name: LEGACY_COOKIE, path: "/api/youtube" });
  if (!old?.refreshToken) return null;
  const s: YouTubeSession = { ...old, churchId: ctx.churchId, accessToken: undefined, expiresAt: undefined };
  await writeSession(ctx, s);
  return s;
}
