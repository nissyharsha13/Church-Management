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
import { ThemeToggle } from "@/components/ThemeToggle";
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
    try { window.history.replaceState(null, "", m === "plan" ? `/sermons/${id}` : `/sermons/${id}?mode=${m}`); } catch { /* ignore */ }
  }, [flush, id]);
  useEffect(() => { document.title = sermon?.title ? `${sermon.title} — Divine Church` : "Divine Church"; }, [sermon?.title]);

  if (sermon === undefined || media === undefined) return <div className="min-h-screen bg-stone-100" />;
  if (sermon === null) return <div className="p-8">{t("notFound")} · <Link className="text-gold-700 underline" href="/">{t("back")}</Link></div>;

  if (mode === "plan") return <PlanSession sermon={sermon} settings={settings} media={media} onEdit={() => setMode("edit")} onStart={() => setMode("live")} onPlan={() => setMode("plan")} />;
  if (mode === "live") return <LiveSession sermon={sermon} settings={settings} media={media} onEdit={() => setMode("edit")} onStart={() => setMode("live")} onPlan={() => setMode("plan")} />;

  const save = async () => { await flush(); setFlash(true); setTimeout(() => setFlash(false), 1800); };
  return (
    <div className="flex h-screen flex-col bg-stone-100 text-stone-900" data-mode="edit">
      <header className="flex shrink-0 flex-wrap items-center gap-2 border-b border-stone-200 bg-surface px-3 py-2">
        <Link href="/" className="btn-ghost px-2" aria-label={t("back")}><ArrowLeft className="h-4 w-4" /></Link>
        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-2">
            <span className="truncate text-lg font-semibold">{sermon.title || "Untitled"}</span>
            <span className="rounded-full bg-gold-100 px-2 py-0.5 text-xs font-semibold text-gold-800">{t("edit")}</span>
          </div>
          <div className="text-xs text-stone-500">{sermon.date} · {sermon.serviceName}</div>
        </div>
        <ThemeToggle />
        <span className="flex items-center gap-1.5 text-sm" title={t("autoSaveHint")} data-testid="save-status">
          {saved ? (
            <span className={`flex items-center gap-1 rounded-full px-2 py-0.5 ${flash ? "bg-emerald-600 text-white" : "bg-emerald-50 text-emerald-700"}`}><Check className="h-3.5 w-3.5" />{t("allSaved")}</span>
          ) : (
            <span className="flex items-center gap-1 rounded-full bg-amber-50 px-2 py-0.5 text-amber-700"><Loader2 className="h-3.5 w-3.5 animate-spin" />{t("saving")}</span>
          )}
        </span>
        <button className="btn-secondary" onClick={save}><Save className="h-4 w-4" />{t("save")}</button>
        <button className="btn-secondary" onClick={() => setMode("plan")} data-testid="mode-done"><Check className="h-4 w-4" />{t("done")}</button>
        <button className="btn-primary" onClick={() => setMode("live")} data-testid="save-and-start"><Play className="h-4 w-4" />{t("saveAndStart")}</button>
      </header>
      <div className="grid min-h-0 flex-1 grid-cols-1 lg:grid-cols-[minmax(0,1fr)_minmax(380px,34%)]">
        <div className="min-h-0 overflow-y-auto p-4"><EditContent sermon={sermon} update={update} /></div>
        <aside className="min-h-0 overflow-y-auto border-l border-stone-200 p-4"><EditDetails sermon={sermon} update={update} /></aside>
      </div>
    </div>
  );
}
