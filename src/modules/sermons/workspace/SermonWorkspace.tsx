"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import { useLiveQuery } from "dexie-react-hooks";
import { ArrowLeft, Check, Loader2, Play, Save } from "lucide-react";
import { db } from "@/lib/db";
import { useChurch } from "@/lib/church/useChurch";
import { useT } from "@/lib/i18n";
import { useCan } from "@/lib/session";
import { useSermonDraft } from "@/modules/sermons/useSermonDraft";
import { UserMenu } from "@/components/UserMenu";
import { EditContent, EditDetails } from "./EditMode";
import { LiveSession, PlanSession } from "./Session";

export type Mode = "plan" | "edit" | "live";

/**
 * One page per sermon (D-019): Plan (read + rehearse) → Edit (in place) → Live
 * (screens, OBS, YouTube). Create sermon opens straight into Edit.
 */
export function SermonWorkspace({ id, initialMode }: { id: string; initialMode: Mode }) {
  const t = useT();
  const { sermon, update, saved, flush } = useSermonDraft(id);
  const media = useLiveQuery(() => db.media.toArray(), []);
  const settings = useChurch();
  const can = useCan();
  const [wanted, setModeRaw] = useState<Mode>(initialMode);
  // Only what this role may do: viewers stay in Plan; operators may go Live but not Edit.
  const mode: Mode = (wanted === "edit" && !can.edit) || (wanted === "live" && !can.live) ? "plan" : wanted;
  const [flash, setFlash] = useState(false);

  // Keep the mode in the address so a reload comes back to it.
  const setMode = useCallback(async (m: Mode) => {
    await flush();
    setModeRaw(m);
    try { window.history.replaceState(null, "", m === "plan" ? `/app/sermons/${id}` : `/app/sermons/${id}?mode=${m}`); } catch { /* ignore */ }
  }, [flush, id]);
  useEffect(() => { document.title = sermon?.title ? `${sermon.title} — Divine Church` : "Divine Church"; }, [sermon?.title]);

  if (sermon === undefined || media === undefined) return <div className="min-h-screen bg-stone-100" />;
  if (sermon === null) return <div className="p-8">{t("notFound")} · <Link className="text-gold-700 underline" href="/app">{t("back")}</Link></div>;

  if (mode === "plan") return <PlanSession sermon={sermon} settings={settings} media={media} onEdit={() => setMode("edit")} onStart={() => setMode("live")} onPlan={() => setMode("plan")} />;
  if (mode === "live") return <LiveSession sermon={sermon} settings={settings} media={media} onEdit={() => setMode("edit")} onStart={() => setMode("live")} onPlan={() => setMode("plan")} />;

  const save = async () => { await flush(); setFlash(true); setTimeout(() => setFlash(false), 1800); };
  return (
    <div className="flex h-dvh flex-col bg-stone-100 text-stone-900" data-mode="edit">
      <header className="flex shrink-0 flex-wrap items-center gap-2 border-b border-stone-200 bg-surface px-3 pb-2 pt-[max(0.5rem,env(safe-area-inset-top))]">
        <Link href="/app" className="btn-ghost px-2" aria-label={t("back")}><ArrowLeft className="h-4 w-4" /></Link>
        <div className="min-w-[10rem] flex-1">
          <div className="flex items-center gap-2">
            <span className="truncate text-lg font-semibold">{sermon.title || "Untitled"}</span>
            <span className="rounded-full bg-gold-100 px-2 py-0.5 text-xs font-semibold text-gold-800">{t("edit")}</span>
          </div>
          <div className="truncate text-xs text-stone-500">{sermon.date} · {sermon.serviceName}</div>
        </div>
        <UserMenu compact />
        <span className="flex items-center gap-1.5 text-sm" title={t("autoSaveHint")} data-testid="save-status">
          {saved ? (
            <span className={`flex items-center gap-1 rounded-full px-2 py-0.5 ${flash ? "bg-emerald-600 text-white" : "bg-emerald-50 text-emerald-700"}`}><Check className="h-3.5 w-3.5" />{t("allSaved")}</span>
          ) : (
            <span className="flex items-center gap-1 rounded-full bg-amber-50 px-2 py-0.5 text-amber-700"><Loader2 className="h-3.5 w-3.5 animate-spin" />{t("saving")}</span>
          )}
        </span>
        {/* Phones: the three actions get their own full-width row. */}
        <div className="flex basis-full gap-2 sm:basis-auto">
          <button className="btn-secondary flex-1 sm:flex-none" onClick={save}><Save className="h-4 w-4" />{t("save")}</button>
          <button className="btn-secondary flex-1 sm:flex-none" onClick={() => setMode("plan")} data-testid="mode-done"><Check className="h-4 w-4" />{t("done")}</button>
          {can.live && <button className="btn-primary flex-[1.6] sm:flex-none" onClick={() => setMode("live")} data-testid="save-and-start"><Play className="h-4 w-4" />{t("saveAndStart")}</button>}
        </div>
      </header>
      {/* Phones: one scrolling column (content, then details). Wider: side by side. */}
      <div className="min-h-0 flex-1 overflow-y-auto md:grid md:grid-cols-[minmax(0,1fr)_minmax(300px,38%)] md:overflow-hidden lg:grid-cols-[minmax(0,1fr)_minmax(380px,34%)]">
        <div className="p-3 sm:p-4 md:min-h-0 md:overflow-y-auto"><EditContent sermon={sermon} update={update} /></div>
        <aside className="border-t border-stone-200 p-3 sm:p-4 md:min-h-0 md:overflow-y-auto md:border-l md:border-t-0"><EditDetails sermon={sermon} update={update} /></aside>
      </div>
    </div>
  );
}
