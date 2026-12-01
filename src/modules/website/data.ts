import "server-only";
import { cacheLife, cacheTag } from "next/cache";
import { createClient } from "@supabase/supabase-js";
import { SUPABASE_KEY, SUPABASE_URL } from "@/lib/supabase/config";
import { serverSupabase } from "@/lib/supabase/server";
import { PAGE_KEYS, type PageContent, type SitePageKey } from "./content";
import type { SiteData } from "./types";

/** Which church this website belongs to (D-028). Later: chosen by the visitor's domain. */
export const SITE_CHURCH = process.env.SITE_CHURCH || "divine-church";
export const SITE_TAG = "site";

/**
 * The published website, cached and shared by all visitors. Publishing in the app refreshes it at once
 * (updateTag); sermons and notices marked "show on website" appear within a minute or two.
 */
export async function getSite(): Promise<SiteData | null> {
  "use cache";
  cacheTag(SITE_TAG);
  cacheLife("minutes");
  if (!SUPABASE_URL || !SUPABASE_KEY) return null;
  const sb = createClient(SUPABASE_URL, SUPABASE_KEY, { auth: { persistSession: false, autoRefreshToken: false } });
  const { data, error } = await sb.rpc("public_site", { p_slug: SITE_CHURCH });
  if (error || !data) return null;
  return data as SiteData;
}

/**
 * The website with the drafts in place of the published text, for the preview in the app: the signed-in
 * person's church (the website's church when they belong to it). Not cached; drafts are readable only by
 * that church's website editors (RLS).
 */
export async function getPreviewSite(): Promise<SiteData | null> {
  const sb = await serverSupabase();
  const { data: churches } = await sb.from("churches").select("id, slug").order("created_at");
  const church = churches?.find((c) => c.slug === SITE_CHURCH) ?? churches?.[0];
  if (!church) return null;
  const [{ data: site }, { data: rows }] = await Promise.all([
    sb.rpc("public_site", { p_slug: church.slug }),
    sb.from("site_pages").select("page, draft").eq("church_id", church.id),
  ]);
  if (!site || !rows) return null;
  const pages: Partial<Record<SitePageKey, PageContent>> = { ...(site as SiteData).pages };
  for (const r of rows) if (PAGE_KEYS.includes(r.page as SitePageKey)) pages[r.page as SitePageKey] = r.draft as PageContent;
  return { ...(site as SiteData), pages, preview: true };
}
