/**
 * Reading a Google Maps link (D-031): the pin's coordinates, the place's name and address. Pure functions;
 * the server action in maps.ts follows the short link (maps.app.goo.gl/…) and fetches the page.
 */

export interface MapPlace {
  /** The link as given (kept for "Open in Google Maps") */
  url: string;
  name: string;
  address: string;
  lat: number | null;
  lng: number | null;
}

/** Hosts a Google Maps link may use. Anything else is refused (no fetching arbitrary addresses). */
const HOSTS = /^(?:maps\.app\.goo\.gl|goo\.gl|g\.co|(?:www\.|maps\.|consent\.)?google\.(?:com|co\.[a-z]{2}|com\.[a-z]{2}|[a-z]{2}))$/i;

export function isGoogleMapsHost(url: string): boolean {
  try {
    const u = new URL(url);
    return u.protocol === "https:" && HOSTS.test(u.hostname);
  } catch {
    return false;
  }
}

const num = (s: string | undefined) => (s && Number.isFinite(Number(s)) ? Number(s) : null);
const valid = (lat: number | null, lng: number | null) => lat !== null && lng !== null && Math.abs(lat) <= 90 && Math.abs(lng) <= 180;

/** The place's pin: "!3d…!4d…" (the place itself) wins over "@lat,lng" (the map's centre) and "?q=lat,lng". */
export function coordinates(url: string): { lat: number; lng: number } | null {
  const pin = /!3d(-?\d+(?:\.\d+)?)!4d(-?\d+(?:\.\d+)?)/.exec(url);
  const at = /@(-?\d+(?:\.\d+)?),(-?\d+(?:\.\d+)?)/.exec(url);
  let q: RegExpExecArray | null = null;
  try {
    const u = new URL(url);
    const p = u.searchParams.get("q") ?? u.searchParams.get("query") ?? u.searchParams.get("ll") ?? u.searchParams.get("destination") ?? "";
    q = /^\s*(-?\d+(?:\.\d+)?)\s*,\s*(-?\d+(?:\.\d+)?)\s*$/.exec(p);
  } catch { /* not a URL */ }
  for (const m of [pin, at, q]) {
    const lat = num(m?.[1]), lng = num(m?.[2]);
    if (m && valid(lat, lng)) return { lat: lat!, lng: lng! };
  }
  return null;
}

/** "Name, rest of the address" from the /maps/place/… part, or a text ?q= search. */
export function placeText(url: string): string {
  const m = /\/maps\/place\/([^/@?]+)/.exec(url);
  let raw = m?.[1] ?? "";
  if (!raw) {
    try {
      const u = new URL(url);
      const q = u.searchParams.get("q") ?? u.searchParams.get("query") ?? "";
      if (!/^\s*-?\d+(\.\d+)?\s*,\s*-?\d+(\.\d+)?\s*$/.test(q)) raw = q;
    } catch { /* not a URL */ }
  }
  try { raw = decodeURIComponent(raw.replace(/\+/g, " ")); } catch { /* keep as is */ }
  return raw.replace(/\s+/g, " ").trim();
}

/** Splits "Skyvue Banquet Hall, 5th Floor, …" into the name and the address. */
export function splitPlace(text: string): { name: string; address: string } {
  const i = text.indexOf(",");
  return i > 0 ? { name: text.slice(0, i).trim(), address: text.slice(i + 1).trim() } : { name: text.trim(), address: "" };
}

/** The place page's title, "Name · Address", from its <meta property="og:title">. */
export function fromPageTitle(html: string): { name: string; address: string } | null {
  const m = /<meta[^>]+(?:property|itemprop)=["'](?:og:title|name)["'][^>]+content=["']([^"']+)["']/i.exec(html)
    ?? /<meta[^>]+content=["']([^"']+)["'][^>]+(?:property|itemprop)=["'](?:og:title|name)["']/i.exec(html);
  if (!m) return null;
  const title = m[1].replace(/&amp;/g, "&").replace(/&#39;/g, "'").replace(/&quot;/g, '"').trim();
  if (!title || /^google maps$/i.test(title)) return null;
  const [name, ...rest] = title.split(/\s+·\s+/);
  return { name: name.trim(), address: rest.join(", ").trim() };
}

/** Everything that can be read from the final (expanded) link and, when fetched, the place's page. */
export function readPlace(original: string, finalUrl: string, html = ""): MapPlace {
  const c = coordinates(finalUrl) ?? coordinates(html.slice(0, 200_000));
  const page = html ? fromPageTitle(html) : null;
  const fromUrl = splitPlace(placeText(finalUrl));
  return {
    url: original,
    name: page?.name || fromUrl.name,
    address: page?.address || fromUrl.address,
    lat: c?.lat ?? null,
    lng: c?.lng ?? null,
  };
}

/** Links that open in Google Maps for a place (pin when known, else the address text). */
export function mapsLinks(p: { lat?: number | null; lng?: number | null; query: string }) {
  const where = p.lat != null && p.lng != null ? `${p.lat},${p.lng}` : p.query;
  const q = encodeURIComponent(where);
  return {
    open: `https://www.google.com/maps/search/?api=1&query=${q}`,
    directions: `https://www.google.com/maps/dir/?api=1&destination=${q}`,
    embed: `https://www.google.com/maps?q=${q}&z=17&output=embed`,
  };
}
