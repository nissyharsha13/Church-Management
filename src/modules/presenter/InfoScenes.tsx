"use client";

import { useEffect, useState } from "react";
import { CalendarDays, Landmark, Megaphone, Smartphone } from "lucide-react";
import { ChurchLogo } from "@/components/ChurchLogo";
import type { PaymentConfig } from "@/lib/db";
import { QR } from "./BrandBoard";
import type { DisplayState, NoticeItem } from "./protocol";

/** UPI payment link (NPCI deep-link format) — any UPI app can scan it. */
export function upiUrl(p: Pick<PaymentConfig, "upiId" | "payeeName">): string {
  const q = new URLSearchParams({ pa: p.upiId.trim(), cu: "INR" });
  if (p.payeeName.trim()) q.set("pn", p.payeeName.trim());
  return `upi://pay?${q.toString()}`;
}

/** Tithes & offerings: message, UPI QR, mobile, UPI ID and bank details (each optional). */
export function OfferingScene({ payment: p, state }: { payment: PaymentConfig; state: DisplayState }) {
  const qr = p.showQr && p.upiId.trim();
  const hasBank = p.showBank && (p.accountNumber || p.ifsc || p.bankName);
  const lines = [
    p.showUpiId && p.upiId && { label: "UPI ID", value: p.upiId, icon: null },
    p.showMobile && p.mobile && { label: "Mobile · మొబైల్", value: p.mobile, icon: <Smartphone className="h-[3cqh] w-[3cqh]" /> },
  ].filter(Boolean) as { label: string; value: string; icon: React.ReactNode }[];
  return (
    <div className="absolute inset-0 flex flex-col items-center px-[6cqw] py-[4cqh] text-center" data-testid="offering-scene">
      <div className="flex items-center gap-[1cqw]">
        <ChurchLogo className="h-[6cqh] w-[6cqh]" />
        <span className="font-[family-name:var(--font-display)] text-[2.6cqh] font-semibold uppercase tracking-[0.1em] text-gold-gloss">{state.church.name}</span>
      </div>
      <div className="mt-[2.5cqh] text-[6.4cqh] font-bold text-gold-gloss animate-shine">{p.messageTe}</div>
      <div className="font-[family-name:var(--font-display)] text-[3.6cqh] tracking-[0.12em] text-gold-100">{p.messageEn}</div>
      <div className="mt-[3cqh] flex flex-1 items-center justify-center gap-[5cqw]">
        {qr && (
          <div className="flex flex-col items-center gap-[1.2cqh]">
            <QR url={upiUrl(p)} className="h-[36cqh] w-[36cqh]" />
            <div className="text-[2.2cqh] text-white/70">Scan with any UPI app · ఏ UPI యాప్‌తోనైనా స్కాన్ చేయండి</div>
          </div>
        )}
        {(lines.length > 0 || hasBank) && (
          <div className="space-y-[2.2cqh] text-left">
            {lines.map((l) => (
              <div key={l.label}>
                <div className="text-[2cqh] uppercase tracking-[0.2em] text-gold-300">{l.label}</div>
                <div className="flex items-center gap-[0.8cqw] text-[4cqh] font-semibold text-white">{l.icon}{l.value}</div>
              </div>
            ))}
            {hasBank && (
              <div className="rounded-[1.2cqh] border border-gold-400/30 bg-black/30 px-[2cqw] py-[1.6cqh]">
                <div className="mb-[0.6cqh] flex items-center gap-[0.6cqw] text-[2cqh] uppercase tracking-[0.2em] text-gold-300"><Landmark className="h-[2.4cqh] w-[2.4cqh]" />Bank transfer · బ్యాంక్</div>
                {p.accountName && <Row k="Name" v={p.accountName} />}
                {p.accountNumber && <Row k="A/c No." v={p.accountNumber} />}
                {p.ifsc && <Row k="IFSC" v={p.ifsc} />}
                {p.bankName && <Row k="Bank" v={p.bankName} />}
              </div>
            )}
          </div>
        )}
        {!qr && lines.length === 0 && !hasBank && <div className="text-[3cqh] text-white/50">Add the UPI ID / bank details in Settings → Payment</div>}
      </div>
      <div className="text-[2.2cqh] italic text-white/60">“God loves a cheerful giver.” — 2 Corinthians 9:7</div>
    </div>
  );
}

function Row({ k, v }: { k: string; v: string }) {
  return (
    <div className="flex gap-[1.2cqw] text-[3cqh] leading-snug">
      <span className="w-[9cqw] text-white/60">{k}</span><span className="font-semibold tabular-nums text-white">{v}</span>
    </div>
  );
}

const PER_PAGE = 4;
const PAGE_MS = 12_000;

/** Selected notices on one board; more than four cycle in pages. */
export function NoticesScene({ items, state }: { items: NoticeItem[]; state: DisplayState }) {
  const [page, setPage] = useState(0);
  const pages = Math.max(1, Math.ceil(items.length / PER_PAGE));
  useEffect(() => {
    if (pages < 2) return;
    const id = setInterval(() => setPage((p) => (p + 1) % pages), PAGE_MS);
    return () => clearInterval(id);
  }, [pages]);
  const shown = items.slice((page % pages) * PER_PAGE, (page % pages) * PER_PAGE + PER_PAGE);
  const single = items.length === 1;
  return (
    <div className="absolute inset-0 flex flex-col px-[6cqw] py-[4cqh]" data-testid="notices-scene">
      <div className="flex items-center gap-[1cqw]">
        <ChurchLogo className="h-[6cqh] w-[6cqh]" />
        <span className="font-[family-name:var(--font-display)] text-[2.6cqh] font-semibold uppercase tracking-[0.1em] text-gold-gloss">{state.church.name}</span>
        <span className="flex-1" />
        {pages > 1 && <span className="text-[2.2cqh] tabular-nums text-white/50">{(page % pages) + 1}/{pages}</span>}
      </div>
      <div className="mt-[2cqh] flex items-center gap-[1cqw]">
        <Megaphone className="h-[5cqh] w-[5cqh] text-gold-300" />
        <span className="text-[5.4cqh] font-bold text-gold-gloss">ప్రకటనలు</span>
        <span className="font-[family-name:var(--font-display)] text-[3.4cqh] tracking-[0.12em] text-gold-100">· Notices</span>
      </div>
      <div className={`mt-[3cqh] grid flex-1 content-center gap-[2.4cqh] ${single ? "" : "grid-cols-2"}`}>
        {shown.map((n) => (
          <div key={n.id} className="rounded-[1.6cqh] border border-gold-400/25 bg-black/30 px-[2.4cqw] py-[2.2cqh]">
            {n.titleTe && <div className={`${single ? "text-[6cqh]" : "text-[3.8cqh]"} font-bold text-white`}>{n.titleTe}</div>}
            <div className={`${n.titleTe ? (single ? "text-[4cqh] text-gold-100" : "text-[2.8cqh] text-gold-100") : single ? "text-[6cqh] font-bold text-white" : "text-[3.8cqh] font-bold text-white"}`}>{n.title}</div>
            {n.whenLabel && <div className={`mt-[0.8cqh] flex items-center gap-[0.6cqw] ${single ? "text-[3.4cqh]" : "text-[2.4cqh]"} font-semibold text-gold-300`}><CalendarDays className="h-[1em] w-[1em]" />{n.whenLabel}</div>}
            {n.details && <div className={`mt-[0.8cqh] whitespace-pre-line ${single ? "text-[3.2cqh]" : "text-[2.2cqh]"} text-white/75`}>{n.details}</div>}
          </div>
        ))}
      </div>
    </div>
  );
}
