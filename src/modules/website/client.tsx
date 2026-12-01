"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { useSession } from "@/lib/session";
import { L } from "./labels";
import { sendPrayerRequest } from "./actions";

/** "Sign in" for visitors; "Open the app" once signed in. */
export function AccountLink({ signIn, openApp }: { signIn: string; openApp: string }) {
  const { session } = useSession();
  const inside = session.status === "ready" || session.status === "no-access";
  return (
    <Link href={inside ? "/app" : "/login"} data-testid="site-account"
      className="flex h-10 items-center whitespace-nowrap rounded-full bg-navy-900 px-4 text-sm font-semibold text-ivory transition-colors hover:bg-navy-700">
      {inside ? openApp : signIn}
    </Link>
  );
}

/** Prayer request form (website). */
export function PrayerForm({ thanks }: { thanks: string }) {
  const [state, setState] = useState<"idle" | "sending" | "sent" | "short" | "failed">("idle");
  const [form, setForm] = useState({ name: "", contact: "", body: "", anonymous: false, website: "" });
  const set = <K extends keyof typeof form>(k: K, v: (typeof form)[K]) => setForm((f) => ({ ...f, [k]: v }));
  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (form.body.trim().length < 3) { setState("short"); return; }
    setState("sending");
    try {
      const r = await sendPrayerRequest(form);
      setState(r.ok ? "sent" : r.error);
      if (r.ok) setForm({ name: "", contact: "", body: "", anonymous: false, website: "" });
    } catch { setState("failed"); }
  };
  if (state === "sent") {
    return (
      <div className="rounded-2xl border border-brass-200 bg-brass-50 p-8 text-center" role="status" data-testid="prayer-sent">
        <p className="font-[family-name:var(--font-serif-display)] text-2xl text-navy-950">{thanks}</p>
        <button type="button" className="mt-5 text-sm font-semibold text-navy-900 underline decoration-brass-400 decoration-2 underline-offset-4" onClick={() => setState("idle")}>{L.sendAnother}</button>
      </div>
    );
  }
  const input = "mt-2 w-full rounded-xl border border-navy-200 bg-white px-4 py-3 text-base text-ink placeholder:text-navy-300 focus:border-navy-700 focus:outline-none focus:ring-2 focus:ring-brass-200";
  const label = "block text-sm font-semibold text-navy-900";
  return (
    <form onSubmit={submit} className="space-y-5" data-testid="prayer-form">
      <label className={label}>{L.yourRequest}
        <textarea className={`${input} min-h-44`} maxLength={2000} required value={form.body} onChange={(e) => set("body", e.target.value)} name="request" />
      </label>
      <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
        <label className={label}>{L.yourName}
          <input className={input} maxLength={100} value={form.name} onChange={(e) => set("name", e.target.value)} name="name" autoComplete="name" />
        </label>
        <label className={label}>{L.yourContact}
          <input className={input} maxLength={100} value={form.contact} onChange={(e) => set("contact", e.target.value)} name="contact" />
        </label>
      </div>
      {/* Trap for bots: hidden from people and screen readers. */}
      <input type="text" tabIndex={-1} autoComplete="off" aria-hidden className="absolute -left-[9999px] h-px w-px opacity-0" value={form.website} onChange={(e) => set("website", e.target.value)} name="website" />
      <label className="flex items-center gap-3 text-[15px] text-ink/80">
        <input type="checkbox" className="h-5 w-5 accent-navy-900" checked={form.anonymous} onChange={(e) => set("anonymous", e.target.checked)} />
        {L.anonymous}
      </label>
      {(state === "short" || state === "failed") && (
        <p className="rounded-xl bg-red-50 px-4 py-3 text-sm text-red-800" role="alert">{state === "short" ? L.tooShort : L.sendFailed}</p>
      )}
      <button type="submit" disabled={state === "sending"} data-testid="prayer-send"
        className="inline-flex h-12 w-full items-center justify-center rounded-full bg-brass-400 px-8 text-[15px] font-semibold text-navy-950 transition-colors hover:bg-brass-300 disabled:opacity-60 sm:w-auto">
        {state === "sending" ? L.sending : L.send}
      </button>
    </form>
  );
}

/** Re-reads the page from the server every few seconds while it is open and visible (Live page). */
export function AutoRefresh({ seconds }: { seconds: number }) {
  const router = useRouter();
  useEffect(() => {
    const id = setInterval(() => { if (document.visibilityState === "visible") router.refresh(); }, seconds * 1000);
    return () => clearInterval(id);
  }, [router, seconds]);
  return null;
}
