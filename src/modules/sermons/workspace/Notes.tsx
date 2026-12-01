"use client";

import { useEffect, useRef, useState } from "react";
import { BookOpen, ChevronDown, ChevronLeft, ChevronRight, ListFilter, MonitorUp, Pause, Play, RotateCcw, Square } from "lucide-react";
import { useT } from "@/lib/i18n";
import { formatReference, parseReference } from "@/lib/bible/reference";
import { translationLang } from "@/lib/bible/translations";
import { EMPTY_SELECTION, selectionToRef, VerseSelector, type VerseSelection } from "@/components/bible/VerseSelector";
import { MediaIcon } from "@/modules/media/components/MediaIcon";
import { formatTime, type MediaItem } from "@/modules/media/types";
import type { Controller } from "@/modules/presenter/useController";
import type { MediaCue, Sermon, VerseCue } from "@/modules/sermons/types";

/**
 * The pastor's notes (Plan + Live): gist, then each point with its own verses
 * and media as tappable tiles. The current point is open; the others are one
 * line with chips. General verses/media and the verse picker at the bottom.
 * Red = on screen now · blue dashed = what → / the clicker shows next.
 */
export function Notes({ sermon, c }: { sermon: Sermon; c: Controller }) {
  const t = useT();
  const pointRefs = useRef<Record<string, HTMLElement | null>>({});
  const current = sermon.points[c.pointIndex]?.id;
  useEffect(() => {
    if (current) pointRefs.current[current]?.scrollIntoView({ block: "nearest", behavior: "smooth" });
  }, [current]);

  const general = { verses: sermon.verses.filter((v) => !v.pointId), media: sermon.media.filter((m) => !m.pointId) };
  return (
    <div className="space-y-3" data-testid="notes">
      {sermon.gist && <p className="rounded-xl border border-stone-200 bg-surface px-4 py-3 text-sm italic leading-relaxed text-stone-600">{sermon.gist}</p>}
      {sermon.points.map((p, i) => {
        const verses = sermon.verses.filter((v) => v.pointId === p.id);
        const media = sermon.media.filter((m) => m.pointId === p.id);
        const open = p.id === current;
        return (
          <section key={p.id} ref={(el) => { pointRefs.current[p.id] = el; }}
            className={`rounded-xl border bg-surface transition ${open ? "border-gold-400 shadow-sm ring-1 ring-gold-200" : "border-stone-200"}`} data-testid="console-point">
            <div className="flex w-full items-center gap-3 px-4 text-left">
              <button className="flex min-h-12 min-w-0 flex-1 items-center gap-3 py-2.5 text-left" onClick={() => c.setPointIndex(i)} aria-expanded={open}>
                <span className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-sm font-bold ${open ? "bg-gold-500 text-white" : i < c.pointIndex ? "bg-emerald-100 text-emerald-700" : "bg-stone-100 text-stone-600"}`}>{i + 1}</span>
                <span className={`min-w-0 flex-1 font-semibold ${open ? "text-xl" : "truncate text-stone-700"}`}>{p.title || "…"}</span>
              </button>
              {!open && (
                <span className="hidden max-w-[55%] flex-wrap justify-end gap-1 xl:flex">
                  {verses.map((v) => <VerseChip key={v.id} v={v} sermon={sermon} c={c} />)}
                  {media.map((m) => <MediaChip key={m.id} cue={m} c={c} />)}
                </span>
              )}
              {p.minutes ? <span className="shrink-0 text-xs text-stone-400">{p.minutes} {t("minutes")}</span> : null}
              <ChevronDown className={`h-4 w-4 shrink-0 text-stone-400 transition-transform ${open ? "" : "-rotate-90"}`} />
            </div>
            {open && (
              <div className="space-y-3 px-4 pb-4 sm:pl-14">
                {p.notes && <div className="whitespace-pre-wrap text-[1.15rem] leading-relaxed text-stone-800" data-testid="point-notes">{p.notes}</div>}
                {(verses.length > 0 || media.length > 0) && (
                  <div className="grid grid-cols-[repeat(auto-fill,minmax(min(100%,15rem),1fr))] gap-2">
                    {verses.map((v, vi) => <VerseTile key={v.id} v={v} n={vi + 1} sermon={sermon} c={c} />)}
                    {media.map((m) => <MediaTile key={m.id} cue={m} c={c} />)}
                  </div>
                )}
              </div>
            )}
          </section>
        );
      })}
      <GeneralSection sermon={sermon} c={c} verses={general.verses} media={general.media} />
    </div>
  );
}

function tileTone(isLive: boolean, isNext: boolean) {
  return isLive ? "border-red-500 bg-red-50" : isNext ? "border-dashed border-sky-500 bg-sky-50/40" : "border-stone-200 bg-surface hover:border-gold-400";
}

function VerseTile({ v, n, sermon, c }: { v: VerseCue; n: number; sermon: Sermon; c: Controller }) {
  const t = useT();
  const pLang = translationLang(sermon.primaryTranslation);
  const live = c.state.scene.kind === "verse" && c.state.scene.cueId === v.id ? c.state.scene : null;
  const isNext = !live && c.nextUp?.cueId === v.id;
  return (
    <div className={`rounded-lg border-2 ${tileTone(!!live, isNext)}`} data-testid="cue-tile">
      <button className="flex w-full items-center gap-2 px-3 py-2.5 text-left" onClick={() => c.actions.showVerseCue(v)} data-testid="console-verse">
        {n <= 9 && <kbd className="rounded bg-stone-100 px-1.5 text-xs text-stone-500">{n}</kbd>}
        <span className="min-w-0 flex-1">
          <span className="font-bold">{formatReference(v.ref, pLang)}</span>
          <span className="ml-2 text-xs text-stone-500">{formatReference(v.ref, "en")}</span>
        </span>
        {live && <span className="rounded bg-red-600 px-1.5 py-0.5 text-[10px] font-bold text-white">{c.rehearsal ? t("preview") : t("live")}</span>}
        {isNext && <span className="rounded bg-sky-600 px-1.5 py-0.5 text-[10px] font-bold text-white" data-testid="next-badge">{t("next")} →</span>}
      </button>
      {live && live.slideCount > 1 && (
        <div className="flex items-center gap-2 border-t border-red-200 px-3 py-1.5">
          <button className="rounded p-1 hover:bg-red-100" onClick={() => c.actions.gotoSlide(-1)} aria-label="Previous slide"><ChevronLeft className="h-4 w-4" /></button>
          <div className="flex flex-1 flex-wrap gap-1">
            {c.active?.slides.map((s, si) => (
              <button key={si} onClick={() => c.actions.showVerse(v.id, v.ref, si)}
                className={`rounded px-1.5 py-0.5 text-xs ${si === live.slideIndex ? "bg-red-600 text-white" : c.nextUp?.cueId === v.id && c.nextUp.slide === si ? "bg-sky-100 text-sky-800 ring-1 ring-sky-400" : "bg-stone-100 text-stone-600"}`}>{s.span}</button>
            ))}
          </div>
          <button className="rounded p-1 hover:bg-red-100" onClick={() => c.actions.gotoSlide(1)} aria-label="Next slide"><ChevronRight className="h-4 w-4" /></button>
        </div>
      )}
    </div>
  );
}

function VerseChip({ v, sermon, c }: { v: VerseCue; sermon: Sermon; c: Controller }) {
  const live = c.state.scene.kind === "verse" && c.state.scene.cueId === v.id;
  return (
    <button onClick={() => c.actions.showVerseCue(v)} data-testid="point-verse-chip"
      className={`rounded-md border px-2 py-0.5 text-xs ${live ? "border-red-500 bg-red-50 font-semibold text-red-700" : c.nextUp?.cueId === v.id ? "border-dashed border-sky-500 text-sky-800" : "border-stone-200 text-stone-600 hover:border-gold-400"}`}>
      {formatReference(v.ref, translationLang(sermon.primaryTranslation))}
    </button>
  );
}

function MediaTile({ cue, c }: { cue: MediaCue; c: Controller }) {
  const t = useT();
  const m = c.mediaById.get(cue.mediaId);
  if (!m) return null;
  const sc = c.state.scene.kind === "media" && c.state.scene.cueId === cue.id ? c.state.scene : null;
  const status = sc && c.mediaStatus?.nonce === sc.nonce ? c.mediaStatus : null;
  return (
    <div className={`rounded-lg border-2 ${tileTone(!!sc, false)}`} data-testid="media-tile">
      <button className="flex w-full items-center gap-2 px-3 py-2.5 text-left" onClick={() => c.actions.showMedia(cue.id, m)} data-testid="console-media">
        <MediaIcon item={m} />
        <span className="min-w-0 flex-1">
          <span className="block truncate font-semibold">{m.title}</span>
          <span className="text-xs text-stone-500">{m.source === "youtube" ? "YouTube" : m.kind}</span>
        </span>
        {sc ? <span className="rounded bg-red-600 px-1.5 py-0.5 text-[10px] font-bold text-white">{c.rehearsal ? t("preview") : t("live")}</span> : <Play className="h-4 w-4 text-stone-400" />}
      </button>
      {sc && m.kind === "video" && <MediaControls c={c} status={status} />}
    </div>
  );
}

function MediaControls({ c, status }: { c: Controller; status: Controller["mediaStatus"] }) {
  const t = useT();
  return (
    <div className="flex items-center gap-1 border-t border-red-200 px-2 py-1.5">
      <button className="rounded p-1.5 hover:bg-red-100" onClick={() => c.actions.mediaCommand(status?.paused ? "play" : "pause")} aria-label={status?.paused ? t("play") : t("pause")}>
        {status?.paused ? <Play className="h-4 w-4" /> : <Pause className="h-4 w-4" />}
      </button>
      <button className="rounded p-1.5 hover:bg-red-100" onClick={() => c.actions.mediaCommand("restart")} aria-label={t("restart")}><RotateCcw className="h-4 w-4" /></button>
      <button className="rounded p-1.5 hover:bg-red-100" onClick={c.actions.clear} aria-label={t("stop")}><Square className="h-4 w-4" /></button>
      {status && <span className="ml-auto text-xs tabular-nums text-stone-500">{formatTime(status.currentTime)} / {formatTime(status.duration)}</span>}
    </div>
  );
}

function MediaChip({ cue, c }: { cue: MediaCue; c: Controller }) {
  const m: MediaItem | undefined = c.mediaById.get(cue.mediaId);
  if (!m) return null;
  const live = c.state.scene.kind === "media" && c.state.scene.cueId === cue.id;
  return (
    <button onClick={() => c.actions.showMedia(cue.id, m)} className={`flex items-center gap-1 rounded-md border px-2 py-0.5 text-xs ${live ? "border-red-500 bg-red-50 font-semibold text-red-700" : "border-stone-200 text-stone-600 hover:border-gold-400"}`}>
      <MediaIcon item={m} className="h-3 w-3" />{m.title}
    </button>
  );
}

/** General verses + media, and "Pick a verse" (book → chapter → verses) with a quiet search box. */
function GeneralSection({ sermon, c, verses, media }: { sermon: Sermon; c: Controller; verses: VerseCue[]; media: MediaCue[] }) {
  const t = useT();
  const [picking, setPicking] = useState(false);
  const [pick, setPick] = useState<VerseSelection>(EMPTY_SELECTION);
  const [query, setQuery] = useState("");
  const pLang = translationLang(sermon.primaryTranslation);
  const pickRef = selectionToRef(pick);
  const typedRef = parseReference(query);
  const adhoc = c.state.scene.kind === "verse" && c.state.scene.cueId.startsWith("adhoc:") ? c.state.scene : null;
  const show = (ref = typedRef ?? pickRef) => {
    if (!ref) return;
    void c.actions.showVerse(`adhoc:${ref.book}.${ref.chapter}.${ref.start}-${ref.end}`, ref);
    setQuery("");
  };
  return (
    <section className="rounded-xl border border-dashed border-stone-300 bg-surface/60 px-4 py-3" data-testid="general-verses">
      <div className="flex flex-wrap items-center gap-2">
        <BookOpen className="h-4 w-4 text-gold-600" />
        <span className="label mb-0">{t("generalVerses")}</span>
        <span className="flex-1" />
        <button onClick={() => setPicking(!picking)} data-testid="pick-verse"
          className={`flex items-center gap-1 rounded-md px-2.5 py-1 text-sm font-medium ${picking ? "bg-gold-500 text-white" : "bg-stone-100 text-stone-700 hover:bg-stone-200"}`}>
          <ListFilter className="h-4 w-4" />{t("pickVerse")}
        </button>
      </div>
      {(verses.length > 0 || media.length > 0) && (
        <div className="mt-2 grid grid-cols-[repeat(auto-fill,minmax(min(100%,15rem),1fr))] gap-2">
          {verses.map((v, i) => <VerseTile key={v.id} v={v} n={i + 1} sermon={sermon} c={c} />)}
          {media.map((m) => <MediaTile key={m.id} cue={m} c={c} />)}
        </div>
      )}
      {adhoc && <div className="mt-2 rounded-lg border-2 border-red-500 bg-red-50 px-3 py-2 text-sm font-semibold">{c.rehearsal ? t("preview") : t("live")}: {adhoc.refPrimary}</div>}
      {picking && (
        <div className="mt-3 space-y-2 rounded-lg border border-gold-200 bg-gold-50/40 p-3">
          <input value={query} onChange={(e) => setQuery(e.target.value)} onKeyDown={(e) => { if (e.key === "Enter") show(); if (e.key === "Escape") (e.target as HTMLInputElement).blur(); }}
            placeholder="యోహాను 3:16 / John 3:16" aria-label={t("quickVerse")} data-testid="quick-verse"
            className="w-full border-0 border-b border-stone-200 bg-transparent px-1 py-1 text-sm outline-none placeholder:text-stone-400 focus:border-gold-500" />
          {query && typedRef && <div className="text-xs text-stone-500">→ {formatReference(typedRef, pLang)} · {formatReference(typedRef, "en")}</div>}
          <VerseSelector value={pick} onChange={setPick} />
          <div className="flex items-center gap-2">
            <button className="btn-primary" disabled={!(typedRef ?? pickRef)} onClick={() => show()} data-testid="pick-show"><MonitorUp className="h-4 w-4" />{t("showOnScreen")}</button>
            {pickRef && !typedRef && <span className="text-sm text-stone-600">{formatReference(pickRef, pLang)} · {formatReference(pickRef, "en")}</span>}
          </div>
        </div>
      )}
    </section>
  );
}
