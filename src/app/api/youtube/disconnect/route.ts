import { churchContext, errorResponse, GOOGLE, readSession, writeSession } from "@/lib/youtube/server";

/** Admin: disconnect the church's channel for everyone. */
export async function POST() {
  try {
    const ctx = await churchContext();
    const s = ctx.admin ? await readSession(ctx) : null;
    await writeSession(ctx, null); // throws admin_only for other roles
    // Best effort: revoke at Google so the token can't be reused.
    if (s) await fetch(GOOGLE.revokeUrl, { method: "POST", headers: { "content-type": "application/x-www-form-urlencoded" }, body: new URLSearchParams({ token: s.refreshToken }) }).catch(() => {});
    return Response.json({ ok: true });
  } catch (e) {
    return errorResponse(e);
  }
}
