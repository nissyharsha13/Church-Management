"use server";

import { serverSupabase } from "@/lib/supabase/server";
import { getPreviewSite } from "./data";
import { pickerVideos } from "./youtube";
import type { YtVideo } from "./youtubeFeed";

export type PickerResult =
  | { ok: true; sermons: YtVideo[]; shorts: YtVideo[]; channels: number }
  | { ok: false; error: "signed_out" | "unavailable" };

/** Fields of Website → Whole website that decide which videos the pickers list (as typed, before saving). */
const FIELDS = ["youtube", "shortsChannels", "shortMaxMinutes", "shortsRefresh"] as const;

/**
 * Website tab → the pickers for fixing a video in a slot (D-033): the main channel's sermons and the Shorts of
 * every Shorts channel. Public videos only; signed-in team members of the church only. Uses the website's
 * cached feeds, so opening the picker costs no extra YouTube units.
 */
export async function loadPickerVideos(form: Partial<Record<(typeof FIELDS)[number], string>>): Promise<PickerResult> {
  const sb = await serverSupabase();
  const { data } = await sb.auth.getClaims();
  if (!data?.claims?.sub) return { ok: false, error: "signed_out" };
  const site = await getPreviewSite();
  if (!site) return { ok: false, error: "unavailable" };
  const page = { ...(site.pages.site ?? {}) };
  for (const k of FIELDS) if (typeof form[k] === "string") page[k] = { en: form[k]!.slice(0, 2000), te: "" };
  const r = await pickerVideos({ ...site, pages: { ...site.pages, site: page } });
  return r ? { ok: true, ...r } : { ok: false, error: "unavailable" };
}
