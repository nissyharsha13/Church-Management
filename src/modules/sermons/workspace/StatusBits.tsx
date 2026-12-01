"use client";

import { useT } from "@/lib/i18n";
import { formatTime } from "@/modules/media/types";
import type { Controller } from "@/modules/presenter/useController";
import type { LiveBits, ScreenTab } from "./Screens";

type Tone = "off" | "on" | "warn" | "live";
const DOT: Record<Tone, string> = { live: "animate-pulse bg-red-500", on: "bg-emerald-500", warn: "bg-amber-400", off: "bg-stone-300" };

/** The state of the three lights: hall screen window, OBS, YouTube (all off at the start). */
function lights(c: Controller, bits: LiveBits) {
  const { obs, live } = bits;
  return {
    presentation: (c.screenConnected ? "on" : "off") as Tone,
    obs: (obs.stream.active ? "on" : obs.status === "connected" ? "warn" : "off") as Tone,
    youtube: (live.ytLive ? "live" : "off") as Tone,
  };
}

/** Title-bar lights. Desktop: three labelled pills. Phone (D-025): one button with three small lights. */
export function Indicators({ c, bits, onTab, compact = false }: { c: Controller; bits: LiveBits; onTab: (t: ScreenTab) => void; compact?: boolean }) {
  const t = useT();
  const { obs, live } = bits;
  const l = lights(c, bits);
  const viewers = live.status?.viewers;
  if (compact) {
    const one = (tone: Tone, label: string, testId: string) => (
      <span className="flex flex-col items-center gap-0.5" data-testid={testId} data-state={tone}>
        <span className={`h-2.5 w-2.5 rounded-full ${DOT[tone]}`} />
        <span className={`text-[10px] font-semibold leading-none ${tone === "live" ? "text-red-600" : tone === "off" ? "text-stone-400" : "text-stone-700"}`}>{label}</span>
      </span>
    );
    return (
      <button onClick={() => onTab("stream")} className="flex h-10 shrink-0 items-center gap-2.5 rounded-full border border-stone-200 bg-surface px-3"
        aria-label={`${t("presentationInd")}, ${t("obsInd")}, ${t("youtubeInd")}`} data-testid="indicators">
        {one(l.presentation, t("screenShort"), "ind-presentation")}
        {one(l.obs, "OBS", "ind-obs")}
        {one(l.youtube, l.youtube === "live" ? `LIVE${viewers != null ? ` ${viewers}` : ""}` : "YT", "ind-youtube")}
      </button>
    );
  }
  const pill = (tone: Tone, label: string, onClick: () => void, testId: string) => (
    <button onClick={onClick} data-testid={testId} data-state={tone}
      className={`flex items-center gap-1.5 rounded-full border px-2.5 py-1 pointer-coarse:py-2 text-xs font-semibold ${tone === "live" ? "border-red-400 bg-red-50 text-red-700" : tone === "on" ? "border-emerald-300 bg-emerald-50 text-emerald-800" : tone === "warn" ? "border-amber-300 bg-amber-50 text-amber-800" : "border-stone-200 bg-surface text-stone-400"}`}>
      <span className={`h-2 w-2 rounded-full ${DOT[tone]}`} />{label}
    </button>
  );
  return (
    <div className="flex flex-wrap items-center gap-1.5" data-testid="indicators">
      {pill(l.presentation, t("presentationInd"), () => onTab("presentation"), "ind-presentation")}
      {pill(l.obs, obs.stream.active ? `${t("obsInd")} · streaming` : obs.status === "connected" ? `${t("obsInd")} · ready` : t("obsInd"), () => onTab("stream"), "ind-obs")}
      {pill(l.youtube, live.ytLive ? `LIVE${viewers != null ? ` · ${viewers}` : ""}` : t("youtubeInd"), () => onTab("stream"), "ind-youtube")}
    </div>
  );
}

/** Sermon time: starts when the screen first leaves the Welcome board; optional target from Settings. */
export function Timer({ c, targetMin, compact = false }: { c: Controller; targetMin: number; compact?: boolean }) {
  const t = useT();
  const target = targetMin > 0 ? targetMin * 60 : 0;
  const over = target > 0 && c.elapsedSec > target;
  return (
    <div className={`shrink-0 rounded-lg font-mono tabular-nums ${compact ? "px-2 py-1 text-base" : "px-3 py-1 text-lg"} ${over ? "bg-red-100 text-red-800" : c.phase === "pre" ? "bg-stone-100 text-stone-400" : "bg-stone-100"}`}
      title={c.phase === "pre" ? t("notStarted") : t("elapsed")} data-testid="timer">
      {formatTime(c.elapsedSec)}{target > 0 && !compact && <span className="text-sm text-stone-500"> / {formatTime(target)}</span>}
    </div>
  );
}
