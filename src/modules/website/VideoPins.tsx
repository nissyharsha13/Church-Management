"use client";

import { useCallback, useEffect, useState } from "react";
import { Loader2, RefreshCw } from "lucide-react";
import { useT } from "@/lib/i18n";
import type { PageContent } from "./content";
import { loadPickerVideos, type PickerResult } from "./youtubeActions";
import { joinPins, parsePins, videoIdFrom, type YtVideo } from "./youtubeFeed";

/*
 * Website tab → Whole website (D-033): fix a video in the Home featured slot or in a Shorts slot, or leave the slot
 * Automatic. The lists come from the website's own (cached) YouTube feeds; any other video can be pasted as a link.
 */

export type Picker = { state: "loading" } | { state: "ready"; sermons: YtVideo[]; shorts: YtVideo[] } | { state: "unavailable" };

/** Loads the pickers' videos while the Whole website page is open; `reload` after changing the channels. */
export function useVideoPicker(active: boolean, form: PageContent): { picker: Picker; reload: () => void } {
  const [picker, setPicker] = useState<Picker>({ state: "loading" });
  const [tick, setTick] = useState(0);
  const channels = form.youtube?.en ?? "", extra = form.shortsChannels?.en ?? "", max = form.shortMaxMinutes?.en ?? "", every = form.shortsRefresh?.en ?? "";
  useEffect(() => {
    if (!active) return;
    let gone = false;
    const id = setTimeout(() => {
      setPicker({ state: "loading" });
      loadPickerVideos({ youtube: channels, shortsChannels: extra, shortMaxMinutes: max, shortsRefresh: every })
        .then((r: PickerResult) => { if (!gone) setPicker(r.ok ? { state: "ready", sermons: r.sermons, shorts: r.shorts } : { state: "unavailable" }); })
        .catch(() => { if (!gone) setPicker({ state: "unavailable" }); });
    }, 0);
    return () => { gone = true; clearTimeout(id); };
    // Channels and limits are read when the page opens and on "Refresh list", not on every keystroke.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [active, tick]);
  return { picker, reload: useCallback(() => setTick((n) => n + 1), []) };
}

const thumb = (id: string) => `https://i.ytimg.com/vi/${id}/mqdefault.jpg`;
const day = (v: YtVideo) => (v.startedAt || v.publishedAt).slice(0, 10);

/** One slot: Automatic, a video from the list, or a pasted link. */
function Slot({ label, value, list, onChange, testId, tall }: {
  label: string; value: string; list: YtVideo[]; onChange: (id: string) => void; testId: string; tall?: boolean;
}) {
  const t = useT();
  const [paste, setPaste] = useState("");
  const [bad, setBad] = useState(false);
  const inList = list.some((v) => v.id === value);
  const chosen = list.find((v) => v.id === value);
  return (
    <div className="flex gap-3 rounded-xl border border-stone-200 p-3" data-testid={testId} data-value={value}>
      <div className={`shrink-0 overflow-hidden rounded-lg bg-stone-100 ${tall ? "h-24 w-14" : "h-14 w-24"}`}>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        {value ? <img key={value} src={thumb(value)} alt="" className="h-full w-full object-cover" onError={(e) => { e.currentTarget.style.visibility = "hidden"; }} /> : <div className="flex h-full items-center justify-center text-[10px] font-semibold uppercase text-stone-400">{t("ytAuto")}</div>}
      </div>
      <div className="min-w-0 flex-1 space-y-2">
        <div className="text-xs font-semibold text-stone-500">{label}</div>
        <select className="input w-full" value={value} aria-label={label} onChange={(e) => onChange(e.target.value)} data-testid={`${testId}-select`}>
          <option value="">{t("ytAutomatic")}</option>
          {value && !inList && <option value={value}>{t("ytPasted")} ({value})</option>}
          {list.map((v) => <option key={v.id} value={v.id}>{day(v)} · {v.title.slice(0, 80)}{v.channelTitle ? ` · ${v.channelTitle}` : ""}</option>)}
        </select>
        <div className="flex gap-2">
          <input className="input min-w-0 flex-1 text-sm" value={paste} placeholder={t("ytPasteLink")} aria-label={`${label}: ${t("ytPasteLink")}`}
            onChange={(e) => { setPaste(e.target.value); setBad(false); }} data-testid={`${testId}-paste`} />
          <button type="button" className="btn-secondary" disabled={!paste.trim()} data-testid={`${testId}-use`}
            onClick={() => { const id = videoIdFrom(paste); if (id) { onChange(id); setPaste(""); } else setBad(true); }}>{t("ytUse")}</button>
        </div>
        {bad && <p className="text-xs text-red-600">{t("ytBadLink")}</p>}
        {chosen && <p className="truncate text-xs text-stone-500">{chosen.title}</p>}
      </div>
    </div>
  );
}

function PickerStatus({ picker, reload }: { picker: Picker; reload: () => void }) {
  const t = useT();
  return (
    <div className="flex flex-wrap items-center gap-2 text-xs text-stone-500">
      {picker.state === "loading" && <><Loader2 className="h-3.5 w-3.5 animate-spin" />{t("ytLoading")}</>}
      {picker.state === "unavailable" && <span data-testid="yt-picker-unavailable">{t("ytUnavailable")}</span>}
      <button type="button" className="inline-flex items-center gap-1 font-semibold text-gold-700 hover:underline" onClick={reload} data-testid="yt-picker-reload">
        <RefreshCw className="h-3.5 w-3.5" />{t("ytReload")}
      </button>
    </div>
  );
}

/** The Home page's featured video: Automatic or fixed. */
export function VideoPinField({ value, onChange, picker, reload }: { value: string; onChange: (id: string) => void; picker: Picker; reload: () => void }) {
  const t = useT();
  return (
    <div className="space-y-2">
      <Slot label={t("ytFeatured")} value={value} list={picker.state === "ready" ? picker.sermons : []} onChange={onChange} testId="yt-featured" />
      <PickerStatus picker={picker} reload={reload} />
    </div>
  );
}

/** The Shorts row: one slot per Short shown, each Automatic or fixed. */
export function ShortPinsField({ value, count, onChange, picker, reload }: {
  value: string; count: number; onChange: (v: string) => void; picker: Picker; reload: () => void;
}) {
  const t = useT();
  const pins = parsePins(value);
  const set = (i: number, id: string) => {
    const next = Array.from({ length: Math.max(count, pins.length) }, (_, j) => pins[j] ?? "");
    next[i] = id;
    onChange(joinPins(next.slice(0, count)));
  };
  const fixed = pins.slice(0, count).filter(Boolean).length;
  return (
    <div className="space-y-2">
      <p className="text-xs text-stone-500" data-testid="yt-shorts-summary">{fixed ? t("ytFixedCount").replace("{n}", String(fixed)).replace("{total}", String(count)) : t("ytAllAutomatic")}</p>
      <div className="grid grid-cols-1 gap-2 lg:grid-cols-2">
        {Array.from({ length: count }, (_, i) => (
          <Slot key={i} label={`${t("ytSlot")} ${i + 1}`} value={pins[i] ?? ""} list={picker.state === "ready" ? picker.shorts : []} onChange={(id) => set(i, id)} testId={`yt-short-${i + 1}`} tall />
        ))}
      </div>
      {fixed > 0 && <button type="button" className="text-xs font-semibold text-gold-700 hover:underline" onClick={() => onChange("")} data-testid="yt-shorts-reset">{t("ytResetAll")}</button>}
      <PickerStatus picker={picker} reload={reload} />
    </div>
  );
}
