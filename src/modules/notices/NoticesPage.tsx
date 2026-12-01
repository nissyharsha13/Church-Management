"use client";

import { useEffect, useState } from "react";
import { useLiveQuery } from "dexie-react-hooks";
import { Check, ChevronDown, Megaphone, Pencil, Plus, Trash2, X } from "lucide-react";
import { db, DEFAULT_CHURCH_ID, noticeActive, type Notice } from "@/lib/db";
import { useT } from "@/lib/i18n";
import { useCan, useSession } from "@/lib/session";
import { PhotoUpload } from "@/components/PhotoUpload";
import { FieldLabel } from "@/components/TeluguConvert";
import { newId } from "@/modules/sermons/types";
import { byWhen, noticeWhen } from "./format";

const EMPTY = { title: "", titleTe: "", details: "", when: "", until: "", image: "", link: "", linkLabel: "" };
type Draft = typeof EMPTY & { id?: string };

/**
 * Notices module: announcements stay active until their date passes (or the
 * "show until" date), then move to History. Active ones can be shown on the
 * screen from the sermon page (Notices tool).
 */
export function NoticesPage() {
  const t = useT();
  const can = useCan();
  const { session } = useSession();
  const churchId = session.status === "ready" ? session.church.id : "";
  const [error, setError] = useState<string | null>(null);
  const all = useLiveQuery(() => db.notices.where("churchId").equals(DEFAULT_CHURCH_ID).toArray(), []);
  const [now, setNow] = useState<number | null>(null);
  useEffect(() => { const id = setTimeout(() => setNow(Date.now()), 0); return () => clearTimeout(id); }, []);
  const [draft, setDraft] = useState<Draft | null>(null);
  const [showHistory, setShowHistory] = useState(false);

  const list = (all ?? []).slice().sort(byWhen);
  const active = now === null ? [] : list.filter((n) => noticeActive(n, now));
  const history = now === null ? [] : list.filter((n) => !noticeActive(n, now)).reverse();

  const save = async () => {
    if (!draft || !draft.title.trim()) return;
    const ts = Date.now();
    const prev = draft.id ? await db.notices.get(draft.id) : undefined;
    await db.notices.put({ ...EMPTY, ...prev, ...draft, id: draft.id ?? newId(), churchId: DEFAULT_CHURCH_ID, title: draft.title.trim(), createdAt: prev?.createdAt ?? ts, updatedAt: ts });
    setDraft(null);
  };
  const remove = async (n: Notice) => { if (confirm(`${t("delete")} “${n.title}”?`)) await db.notices.delete(n.id); };

  return (
    <div className="space-y-5">
      <div className="flex items-center gap-3">
        <h1 className="flex-1 text-2xl font-bold">{t("notices")}</h1>
        {can.edit && !draft && <button className="btn-primary" onClick={() => setDraft({ ...EMPTY })} data-testid="notice-new"><Plus className="h-4 w-4" />{t("newNotice")}</button>}
      </div>
      <p className="text-sm text-stone-500">{t("noticesHint")}</p>

      {draft && (
        <section className="card space-y-4 p-5" data-testid="notice-form">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div><label className="label" htmlFor="nt">{t("noticeTitle")}</label><input id="nt" className="input" value={draft.title} onChange={(e) => setDraft({ ...draft, title: e.target.value })} placeholder="Youth retreat" autoFocus /></div>
            <div><FieldLabel htmlFor="ntTe" value={draft.titleTe} onChange={(v) => setDraft({ ...draft, titleTe: v })}>{t("noticeTitleTe")}</FieldLabel><input id="ntTe" className="input" value={draft.titleTe} onChange={(e) => setDraft({ ...draft, titleTe: e.target.value })} /></div>
            <div className="sm:col-span-2"><label className="label" htmlFor="nd">{t("noticeDetails")}</label><textarea id="nd" className="input min-h-16" value={draft.details} onChange={(e) => setDraft({ ...draft, details: e.target.value })} placeholder="Venue, timing, who to contact…" /></div>
            <div><label className="label" htmlFor="nw">{t("noticeWhen")}</label><input id="nw" type="datetime-local" className="input" value={draft.when} onChange={(e) => setDraft({ ...draft, when: e.target.value })} /></div>
            <div><label className="label" htmlFor="nu">{t("noticeUntil")}</label><input id="nu" type="date" className="input" value={draft.until} onChange={(e) => setDraft({ ...draft, until: e.target.value })} /><p className="mt-1 text-xs text-stone-500">{t("noticeUntilHint")}</p></div>
            <div className="sm:col-span-2">
              <div className="label">{t("noticeBanner")}</div>
              <p className="-mt-0.5 mb-2 text-xs text-stone-500">{t("noticeBannerHint")}</p>
              {churchId && <PhotoUpload churchId={churchId} name="notice" label={t("noticeBanner")} value={draft.image} onChange={(url) => setDraft((d) => (d ? { ...d, image: url } : d))} onError={setError} />}
            </div>
            <div><label className="label" htmlFor="nl">{t("noticeLink")}</label><input id="nl" type="url" className="input" value={draft.link} onChange={(e) => setDraft({ ...draft, link: e.target.value })} placeholder="https://meet.google.com/…" /><p className="mt-1 text-xs text-stone-500">{t("noticeLinkHint")}</p></div>
            <div><label className="label" htmlFor="nll">{t("noticeLinkLabel")}</label><input id="nll" className="input" value={draft.linkLabel} onChange={(e) => setDraft({ ...draft, linkLabel: e.target.value })} placeholder={t("noticeLinkLabelHint")} /></div>
            {error && <p className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700 sm:col-span-2" role="alert">{error}</p>}
          </div>
          <div className="flex justify-end gap-2">
            <button className="btn-ghost" onClick={() => setDraft(null)}><X className="h-4 w-4" />{t("cancel")}</button>
            <button className="btn-primary" onClick={save} disabled={!draft.title.trim()} data-testid="notice-save"><Check className="h-4 w-4" />{t("save")}</button>
          </div>
        </section>
      )}

      <section className="space-y-2" data-testid="notices-active">
        <h2 className="label">{t("activeNotices")} · {active.length}</h2>
        {now !== null && active.length === 0 && <p className="card p-5 text-sm text-stone-500">{t("noNotices")}</p>}
        {active.map((n) => <NoticeRow key={n.id} n={n} canEdit={can.edit} onEdit={() => setDraft({ ...EMPTY, ...n })} onDelete={() => remove(n)} />)}
      </section>

      {history.length > 0 && (
        <section className="space-y-2">
          <button className="label flex items-center gap-1" onClick={() => setShowHistory(!showHistory)} data-testid="notices-history-toggle">
            <ChevronDown className={`h-3.5 w-3.5 transition-transform ${showHistory ? "" : "-rotate-90"}`} />{t("noticeHistory")} · {history.length}
          </button>
          {showHistory && history.map((n) => <NoticeRow key={n.id} n={n} past canEdit={can.edit} onEdit={() => setDraft({ ...EMPTY, ...n })} onDelete={() => remove(n)} />)}
        </section>
      )}
    </div>
  );
}

function NoticeRow({ n, past, canEdit, onEdit, onDelete }: { n: Notice; past?: boolean; canEdit: boolean; onEdit: () => void; onDelete: () => void }) {
  const t = useT();
  return (
    <div className={`card flex items-start gap-3 p-4 ${past ? "opacity-60" : ""}`} data-testid="notice-row">
      {n.image
        // eslint-disable-next-line @next/next/no-img-element
        ? <img src={n.image} alt="" className="h-14 w-24 shrink-0 rounded-md object-cover" />
        : <Megaphone className="mt-1 h-4 w-4 shrink-0 text-gold-600" />}
      <div className="min-w-0 flex-1">
        <div className="font-semibold">{n.titleTe ? `${n.titleTe} · ${n.title}` : n.title}</div>
        {(n.when || n.until) && <div className="text-xs text-gold-800">{noticeWhen(n)}{n.until && <span className="text-stone-500"> · {t("noticeShownUntil")} {n.until}</span>}</div>}
        {n.details && <p className="mt-1 whitespace-pre-wrap text-sm text-stone-600">{n.details}</p>}
        {n.link && <a href={n.link} target="_blank" rel="noopener" className="mt-1 inline-block text-sm text-gold-700 underline">{n.linkLabel || n.link} ↗</a>}
      </div>
      {canEdit && <button className="btn-ghost px-2" onClick={onEdit} aria-label={t("edit")}><Pencil className="h-4 w-4" /></button>}
      {canEdit && <button className="btn-danger px-2" onClick={onDelete} aria-label={t("delete")}><Trash2 className="h-4 w-4" /></button>}
    </div>
  );
}
