"use server";

import { createClient } from "@supabase/supabase-js";
import { SUPABASE_KEY, SUPABASE_URL } from "@/lib/supabase/config";
import { SITE_CHURCH } from "./data";

export type PrayerResult = { ok: true } | { ok: false; error: "short" | "failed" };

/**
 * The website's prayer request form. Sent as a visitor (no sign-in): the database function checks
 * lengths and limits how many arrive per hour, and only the prayer team and pastors can read them.
 */
export async function sendPrayerRequest(form: { name: string; contact: string; body: string; anonymous: boolean; website: string }): Promise<PrayerResult> {
  // Hidden "website" field: people never see it, so if it's filled in, a bot sent the form. Pretend it worked.
  if (form.website) return { ok: true };
  const body = String(form.body ?? "").trim();
  if (body.length < 3) return { ok: false, error: "short" };
  if (!SUPABASE_URL || !SUPABASE_KEY) return { ok: false, error: "failed" };
  const sb = createClient(SUPABASE_URL, SUPABASE_KEY, { auth: { persistSession: false, autoRefreshToken: false } });
  const { error } = await sb.rpc("submit_prayer_request", {
    p_slug: SITE_CHURCH,
    p_name: String(form.name ?? "").slice(0, 100),
    p_contact: String(form.contact ?? "").slice(0, 100),
    p_body: body.slice(0, 2000),
    p_anonymous: !!form.anonymous,
  });
  return error ? { ok: false, error: "failed" } : { ok: true };
}
