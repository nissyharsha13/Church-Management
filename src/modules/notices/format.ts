import type { Notice } from "@/lib/db";

/** "Sun, 7 Dec · 6:00 PM" (English) for a notice's event time; "" when undated. */
export function noticeWhen(n: Pick<Notice, "when">, locale = "en-IN"): string {
  if (!n.when) return "";
  const d = new Date(n.when);
  if (Number.isNaN(d.getTime())) return "";
  const day = d.toLocaleDateString(locale, { weekday: "short", day: "numeric", month: "short" });
  const hasTime = n.when.length > 10 && !n.when.endsWith("T00:00");
  return hasTime ? `${day} · ${d.toLocaleTimeString(locale, { hour: "numeric", minute: "2-digit", hour12: true })}` : day;
}

/** Sort: soonest event first; undated last. */
export function byWhen(a: Pick<Notice, "when">, b: Pick<Notice, "when">) {
  if (!a.when) return 1;
  if (!b.when) return -1;
  return a.when.localeCompare(b.when);
}
