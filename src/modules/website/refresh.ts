"use server";

import { updateTag } from "next/cache";
import { serverSupabase } from "@/lib/supabase/server";
import { SITE_TAG } from "./data";

/**
 * After publishing in the app: show the new version on the website at once instead of within the minute.
 * Only for signed-in people; the publishing itself is checked by the database (publish_site_page).
 */
export async function refreshSite(): Promise<boolean> {
  const sb = await serverSupabase();
  const { data } = await sb.auth.getClaims();
  if (!data?.claims?.sub) return false;
  updateTag(SITE_TAG);
  return true;
}
