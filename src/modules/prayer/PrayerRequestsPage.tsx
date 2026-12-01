"use client";

import { useCallback, useEffect, useState } from "react";
import { HandHeart, Loader2, Mail, Phone } from "lucide-react";
import { useT } from "@/lib/i18n";
import { useSession } from "@/lib/session";
import { supabase } from "@/lib/supabase/client";

type Status = "open" | "praying" | "answered" | "closed";
const STATUSES: Status[] = ["open", "praying", "answered", "closed"];
interface Request {
  id: string; title: string; body: string; requester_name: string | null; requester_contact: string | null;
  is_anonymous: boolean; status: Status; created_at: string; submitted_by: string | null;
}

/**
 * Prayer requests (D-028), e.g. from the website's form. Readable by Admin, Pastor and the prayer team only
 * (the database's rule); they set each request's status as they pray and follow up.
 */
export function PrayerRequestsPage() {
  const t = useT();
  const { session } = useSession();
  const ready = session.status === "ready" ? session : null;
  const churchId = ready?.church.id;
  const [list, setList] = useState<Request[] | null>(null);
  const [all, setAll] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    if (!churchId) return;
    let q = supabase().from("prayer_requests")
      .select("id, title, body, requester_name, requester_contact, is_anonymous, status, created_at, submitted_by")
      .eq("church_id", churchId).order("created_at", { ascending: false }).limit(200);
    if (!all) q = q.in("status", ["open", "praying"]);
    const { data, error: e } = await q;
    if (e) setError(e.message); else setList(data as Request[]);
  }, [churchId, all]);
  useEffect(() => { const id = setTimeout(() => { void load(); }, 0); return () => clearTimeout(id); }, [load]);

  if (!ready) return null;
  if (!ready.can.prayer) return <p className="card p-6 text-sm text-stone-600">{t("notAllowed")}</p>;

  const setStatus = async (r: Request, status: Status) => {
    setError(null);
    const { error: e } = await supabase().from("prayer_requests").update({ status, answered_at: status === "answered" ? new Date().toISOString() : null }).eq("id", r.id);
    if (e) setError(e.message); else setList((l) => l?.map((x) => (x.id === r.id ? { ...x, status } : x)) ?? null);
  };

  return (
    <div className="space-y-5" data-testid="prayer-page">
      <div>
        <h1 className="text-2xl font-bold">{t("prayerRequests")}</h1>
        <p className="mt-1 max-w-2xl text-sm text-stone-500">{t("prayerRequestsHint")}</p>
      </div>
      <label className="flex items-center gap-2 text-sm">
        <input type="checkbox" className="h-4 w-4 accent-amber-600" checked={all} onChange={(e) => setAll(e.target.checked)} />
        {t("showAnsweredClosed")}
      </label>
      {error && <p className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700" role="alert">{error}</p>}
      {!list && <Loader2 className="h-5 w-5 animate-spin text-gold-500" />}
      {list?.length === 0 && <p className="card p-6 text-sm text-stone-500">{t("noPrayerRequests")}</p>}
      <div className="grid grid-cols-1 gap-3 lg:grid-cols-2">
        {list?.map((r) => {
          const contact = r.requester_contact ?? "";
          const isMail = contact.includes("@");
          return (
            <article key={r.id} className="card space-y-2 p-4" data-testid="prayer-request">
              <div className="flex flex-wrap items-center gap-2 text-xs text-stone-500">
                <HandHeart className="h-4 w-4 text-gold-600" />
                <span>{new Date(r.created_at).toLocaleString()}</span>
                <span>· {r.submitted_by ? t("fromMember") : t("fromWebsite")}</span>
              </div>
              <p className="whitespace-pre-wrap">{r.body}</p>
              <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-sm">
                <span className="font-medium">{r.requester_name || t("noName")}</span>
                {r.is_anonymous && <span className="rounded-full bg-amber-100 px-2 py-0.5 text-xs text-amber-900">{t("keepPrivate")}</span>}
                {contact && (
                  <a className="inline-flex items-center gap-1 text-gold-700 underline" href={isMail ? `mailto:${contact}` : `tel:${contact.replace(/[^\d+]/g, "")}`}>
                    {isMail ? <Mail className="h-3.5 w-3.5" /> : <Phone className="h-3.5 w-3.5" />}{contact}
                  </a>
                )}
              </div>
              <select className="rounded-lg border border-stone-300 bg-surface px-2 py-1.5 text-sm" value={r.status}
                onChange={(e) => setStatus(r, e.target.value as Status)} aria-label={t("status")} data-testid="prayer-status">
                {STATUSES.map((s) => <option key={s} value={s}>{t(`prayer_${s}`)}</option>)}
              </select>
            </article>
          );
        })}
      </div>
    </div>
  );
}
