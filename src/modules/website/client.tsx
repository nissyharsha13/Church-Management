"use client";

import Link from "next/link";
import { useState, useSyncExternalStore } from "react";
import { useSession } from "@/lib/session";
import type { Bi } from "./content";
import { SITE_LANG_KEY } from "./lang";
import { L } from "./labels";
import { T } from "./text";
import { sendPrayerRequest } from "./actions";

function readLang(): "en" | "te" {
  return document.documentElement.getAttribute("data-site-lang") === "te" ? "te" : "en";
}
const listeners = new Set<() => void>();
function subscribe(fn: () => void) { listeners.add(fn); return () => { listeners.delete(fn); }; }

/** Switches the website between English and Telugu (both are already in the page). */
export function LangToggle() {
  const lang = useSyncExternalStore(subscribe, readLang, () => "en" as const);
  const next = lang === "te" ? "en" : "te";
  const choose = () => {
    document.documentElement.setAttribute("data-site-lang", next);
    document.documentElement.lang = next;
    try { localStorage.setItem(SITE_LANG_KEY, next); } catch { /* private mode */ }
    listeners.forEach((fn) => fn());
  };
  return (
    <button type="button" onClick={choose} data-testid="site-lang"
      className="flex h-10 items-center whitespace-nowrap rounded-lg border border-stone-300 px-3 text-sm font-medium hover:border-gold-400 dark:border-stone-700"
      aria-label={next === "te" ? "తెలుగులో చూడండి" : "View in English"} lang={next}>
      {next === "te" ? "తెలుగు" : "English"}
    </button>
  );
}

/** "Sign in" for visitors; "Open the app" once signed in. */
export function AccountLink({ signIn, openApp }: { signIn: Bi; openApp: Bi }) {
  const { session } = useSession();
  const inside = session.status === "ready" || session.status === "no-access";
  return (
    <Link href={inside ? "/app" : "/login"} data-testid="site-account"
      className="flex h-10 items-center whitespace-nowrap rounded-lg bg-[image:var(--gold-gloss-deep)] px-3 text-sm font-semibold text-white shadow-sm hover:brightness-110">
      <T v={inside ? openApp : signIn} />
    </Link>
  );
}

/** Prayer request form (website). */
export function PrayerForm({ thanks }: { thanks: Bi }) {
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
      <div className="rounded-2xl border border-gold-200 bg-gold-50 p-6 text-center dark:border-gold-800 dark:bg-stone-900" role="status" data-testid="prayer-sent">
        <p className="text-lg"><T v={thanks} /></p>
        <button type="button" className="mt-4 text-sm font-medium text-gold-800 underline dark:text-gold-300" onClick={() => setState("idle")}><T v={L.sendAnother} /></button>
      </div>
    );
  }
  const input = "mt-1 w-full rounded-xl border border-stone-300 bg-white px-3 py-2.5 text-base dark:border-stone-700 dark:bg-stone-900";
  return (
    <form onSubmit={submit} className="space-y-4" data-testid="prayer-form">
      <label className="block text-sm font-medium"><T v={L.yourRequest} />
        <textarea className={`${input} min-h-40`} maxLength={2000} required value={form.body} onChange={(e) => set("body", e.target.value)} name="request" />
      </label>
      <label className="block text-sm font-medium"><T v={L.yourName} />
        <input className={input} maxLength={100} value={form.name} onChange={(e) => set("name", e.target.value)} name="name" autoComplete="name" />
      </label>
      <label className="block text-sm font-medium"><T v={L.yourContact} />
        <input className={input} maxLength={100} value={form.contact} onChange={(e) => set("contact", e.target.value)} name="contact" />
      </label>
      {/* Trap for bots: hidden from people and screen readers. */}
      <input type="text" tabIndex={-1} autoComplete="off" aria-hidden className="absolute -left-[9999px] h-px w-px opacity-0" value={form.website} onChange={(e) => set("website", e.target.value)} name="website" />
      <label className="flex items-center gap-2 text-sm">
        <input type="checkbox" className="h-5 w-5 accent-amber-600" checked={form.anonymous} onChange={(e) => set("anonymous", e.target.checked)} />
        <T v={L.anonymous} />
      </label>
      {(state === "short" || state === "failed") && (
        <p className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700" role="alert"><T v={state === "short" ? L.tooShort : L.sendFailed} /></p>
      )}
      <button type="submit" disabled={state === "sending"} className="h-12 w-full rounded-xl bg-[image:var(--gold-gloss-deep)] text-base font-semibold text-white shadow hover:brightness-110 disabled:opacity-60 sm:w-auto sm:px-8" data-testid="prayer-send">
        <T v={state === "sending" ? L.sending : L.send} />
      </button>
    </form>
  );
}
