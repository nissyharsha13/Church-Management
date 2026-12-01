/** UPI payment link (NPCI deep-link format) — any UPI app can scan it. Shared by the Offering screen and the website. */
export function upiUrl(p: { upiId: string; payeeName?: string }): string {
  const q = new URLSearchParams({ pa: p.upiId.trim(), cu: "INR" });
  if (p.payeeName?.trim()) q.set("pn", p.payeeName.trim());
  return `upi://pay?${q.toString()}`;
}
