"use server";

import { serverSupabase } from "@/lib/supabase/server";
import { isGoogleMapsHost, readPlace, type MapPlace } from "./mapsLink";

export type MapsResult = { ok: true; place: MapPlace } | { ok: false; error: "signed_out" | "not_maps" | "unreadable" };

/**
 * Website tab → Visit → "Fetch from Google Maps" (D-031): follows a Google Maps link (short links included)
 * and reads the place's pin, name and address. Only Google Maps addresses are fetched, step by step, so the
 * server can't be used to fetch anything else; and only for signed-in team members.
 */
export async function resolveMapsLink(input: string): Promise<MapsResult> {
  const sb = await serverSupabase();
  const { data } = await sb.auth.getClaims();
  if (!data?.claims?.sub) return { ok: false, error: "signed_out" };
  const original = input.trim();
  if (!isGoogleMapsHost(original)) return { ok: false, error: "not_maps" };
  const headers = { "user-agent": "Mozilla/5.0 (compatible; church-website)", "accept-language": "en-IN,en;q=0.9" };
  let url = original;
  let html = "";
  try {
    for (let hop = 0; hop < 6; hop++) {
      const res = await fetch(url, { redirect: "manual", headers, signal: AbortSignal.timeout(8000) });
      const next = res.headers.get("location");
      if (res.status >= 300 && res.status < 400 && next) {
        let target = new URL(next, url).toString();
        // Google's cookie-consent page carries the real address in "continue".
        const cont = new URL(target).searchParams.get("continue");
        if (/consent\./i.test(new URL(target).hostname) && cont) target = cont;
        if (!isGoogleMapsHost(target)) return { ok: false, error: "not_maps" };
        url = target;
        continue;
      }
      if (res.ok) html = (await res.text()).slice(0, 500_000);
      break;
    }
  } catch {
    // Network trouble: read what the link itself says.
  }
  const place = readPlace(original, url, html);
  if (!place.name && !place.address && place.lat === null) return { ok: false, error: "unreadable" };
  return { ok: true, place };
}
