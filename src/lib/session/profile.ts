/** Profile helpers (D-023): initials for the default picture, mobile numbers. */

const graphemes = (s: string): string[] => {
  if (typeof Intl !== "undefined" && "Segmenter" in Intl) {
    return [...new Intl.Segmenter(undefined, { granularity: "grapheme" }).segment(s)].map((x) => x.segment);
  }
  return [...s];
};

/**
 * Up to two capital initials: first letters of the first and last words ("john k. david" → "JD").
 * Works for Telugu too (a whole letter with its vowel sign, e.g. "కి"). Falls back to the email.
 */
export function initials(name: string, email = ""): string {
  const words = name.replace(/[^\p{L}\p{M}\p{N}\s]/gu, " ").trim().split(/\s+/).filter(Boolean);
  const source = words.length ? words : [email.split("@")[0].replace(/[^\p{L}\p{N}]/gu, "")].filter(Boolean);
  if (!source.length) return "?";
  const first = graphemes(source[0])[0] ?? "";
  const last = source.length > 1 ? graphemes(source[source.length - 1])[0] ?? "" : "";
  return (first + last).toLocaleUpperCase();
}

/**
 * A mobile number in international form, or null if it doesn't look like one.
 * Ten digits starting 6–9 are taken as Indian (+91); otherwise a country code is needed.
 */
export function normalizeMobile(input: string): string | null {
  const raw = input.trim();
  if (!raw) return "";
  const digits = raw.replace(/[^\d]/g, "");
  if (raw.startsWith("+")) return digits.length >= 8 && digits.length <= 15 ? `+${digits}` : null;
  if (/^0?[6-9]\d{9}$/.test(digits)) return `+91${digits.slice(-10)}`;
  if (/^91[6-9]\d{9}$/.test(digits)) return `+${digits}`;
  return null;
}
