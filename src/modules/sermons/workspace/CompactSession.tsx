"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { ArrowLeft, ChevronLeft, ChevronRight, EllipsisVertical, Pencil, Play, Square } from "lucide-react";
import type { ChurchSettings } from "@/lib/db";
import { useT, useUILang } from "@/lib/i18n";
import { useCan } from "@/lib/session";
import { BottomSheet } from "@/components/BottomSheet";
import { UserMenu } from "@/components/UserMenu";
import type { Controller } from "@/modules/presenter/useController";
import type { Sermon } from "@/modules/sermons/types";
import { StreamButton } from "@/modules/streaming/LiveStream";
import { Notes } from "./Notes";
import { nextLabel, sceneLabel } from "./onScreen";
import { Monitor, Screens, type LiveBits, type ScreenTab } from "./Screens";
import { Indicators, Timer } from "./StatusBits";
import { Toolbar, type Menu, type PrayerChoice } from "./Toolbar";

interface Props {
  sermon: Sermon; settings: ChurchSettings; c: Controller; liveBits: LiveBits | null;
  onEdit: () => void; onStart: () => void; onPlan: () => void;
  menu: Menu; setMenu: (m: Menu) => void; prayer: PrayerChoice; setPrayer: (p: PrayerChoice) => void;
  tab: ScreenTab; setTab: (t: ScreenTab) => void;
  endSermon: () => void; leave: (e: React.MouseEvent) => void;
}

/**
 * The sermon page on a phone (D-025), portrait first, landscape too:
 *   header (back · title · timer · you · Start / ⋮) + status strip (lights · stream button · End sermon)
 *   tools row (scrolls sideways) · notes (most of the screen) · bottom bar (◀ · on screen now · NEXT ▶)
 * Tapping "on screen now" or a light opens Screens / OBS / YouTube in a panel from the bottom.
 */
export function CompactSession({ sermon, settings, c, liveBits, onEdit, onStart, onPlan, menu, setMenu, prayer, setPrayer, tab, setTab, endSermon, leave }: Props) {
  const t = useT();
  const lang = useUILang();
  const can = useCan();
  const [sheet, setSheet] = useState(false);
  const isLive = !!liveBits;
  const ended = c.phase === "ended";
  const openTab = (tb: ScreenTab) => { setTab(tb); setSheet(true); };
  const next = nextLabel(c.nextUp, sermon, lang);

  return (
    <div className="flex h-dvh flex-col bg-stone-100 text-stone-900" data-mode={isLive ? "live" : "plan"} data-layout="compact">
      <header className="flex shrink-0 flex-wrap items-center gap-x-1.5 gap-y-1.5 border-b border-stone-200 bg-surface px-2 pb-1.5 pt-[max(0.375rem,env(safe-area-inset-top))]">
        <Link href="/app" onClick={leave} className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full hover:bg-stone-100" aria-label={t("back")}><ArrowLeft className="h-5 w-5" /></Link>
        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-1.5">
            <span className="truncate font-semibold leading-tight" data-testid="sermon-title">{sermon.title || "Untitled"}</span>
            {!isLive && <span className="shrink-0 rounded-full bg-stone-100 px-1.5 py-0.5 text-[10px] font-semibold text-stone-500">{t("planMode")}</span>}
          </div>
          <div className="truncate text-xs text-stone-500 [@media(max-height:500px)]:hidden">{sermon.date} · {sermon.serviceName}{sermon.speaker ? ` · ${sermon.speaker}` : ""}</div>
        </div>

        {isLive && liveBits && (
          // Portrait: its own row under the title. Landscape (wider): inline, to save height.
          <div className="order-last flex basis-full items-center gap-1.5 overflow-x-auto [scrollbar-width:none] sm:order-none sm:basis-auto" data-testid="status-strip">
            <Indicators c={c} bits={liveBits} onTab={openTab} compact />
            <StreamButton live={liveBits.live} obs={liveBits.obs} sermonEnded={ended} />
            {!ended && (
              <button className="btn hidden shrink-0 border border-red-300 text-red-700 hover:bg-red-50 min-[380px]:inline-flex" onClick={endSermon} data-testid="end-sermon">
                <Square className="h-4 w-4" />{t("endSession")}
              </button>
            )}
            {ended && <span className="shrink-0 rounded-full bg-emerald-100 px-2 py-1 text-xs font-semibold text-emerald-700" data-testid="sermon-ended">{t("sermonEnded")}</span>}
            {ended && <button className="btn-secondary shrink-0" onClick={onPlan} data-testid="back-to-plan">{t("backToPlan")}</button>}
          </div>
        )}

        {isLive && <Timer c={c} targetMin={settings.sermonTargetMin} compact />}
        <UserMenu compact />
        {!isLive && can.edit && (
          <button className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-stone-200 hover:border-gold-400" onClick={onEdit} aria-label={t("edit")} data-testid="mode-edit">
            <Pencil className="h-4 w-4" />
          </button>
        )}
        {!isLive && can.live && <button className="btn-primary shrink-0 px-4" onClick={onStart} data-testid="mode-start"><Play className="h-4 w-4" />{t("start")}</button>}
        {/* Very narrow phones: End sermon doesn't fit in the strip, so it lives in ⋮. */}
        {isLive && !ended && <MoreMenu><button className="flex w-full items-center gap-2 rounded-lg px-3 py-3 text-left text-sm font-semibold text-red-700 hover:bg-red-50" onClick={endSermon} data-testid="end-sermon-menu"><Square className="h-4 w-4" />{t("endSession")}</button></MoreMenu>}
      </header>

      <Toolbar c={c} sermon={sermon} settings={settings} menu={menu} setMenu={setMenu} prayer={prayer} setPrayer={setPrayer} showKeys={() => {}} compact />

      <main className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-3 py-3"><Notes sermon={sermon} c={c} /></main>

      {/* Bottom bar: previous · what's on screen (opens the screens panel) · NEXT */}
      <nav className="flex shrink-0 items-stretch gap-2 border-t border-stone-200 bg-surface px-2 pt-2 pb-[max(0.5rem,env(safe-area-inset-bottom))]" data-testid="dock">
        <button className="flex w-12 shrink-0 items-center justify-center rounded-xl border border-stone-200 bg-surface active:bg-stone-100" onClick={() => c.actions.gotoSlide(-1)} aria-label={t("previous")} data-testid="dock-prev">
          <ChevronLeft className="h-6 w-6" />
        </button>
        <button className="flex min-w-0 flex-1 items-center gap-2 rounded-xl border border-stone-200 bg-surface px-1.5 py-1.5 text-left active:bg-stone-100" onClick={() => setSheet(true)} aria-label={t("openScreens")} data-testid="dock-now">
          <div className="theme-fixed w-[4.75rem] shrink-0 [@media(max-height:500px)]:w-[3.75rem]"><Monitor c={c} audience="stream" className="rounded-md ring-0" /></div>
          <div className="min-w-0">
            <div className="text-[10px] font-semibold uppercase tracking-wide text-stone-500">{isLive ? t("onScreen") : t("preview")}</div>
            <div className="truncate text-sm font-semibold" data-testid="dock-now-label">{sceneLabel(c.state.scene, t)}</div>
          </div>
        </button>
        <button className="btn-primary min-h-14 w-[7.25rem] shrink-0 flex-col gap-0 px-2 py-1 disabled:opacity-50" onClick={() => c.actions.gotoSlide(1)} disabled={!c.nextUp} data-testid="dock-next">
          <span className="flex items-center text-base font-bold">{t("upNext")}<ChevronRight className="h-5 w-5" /></span>
          <span className="w-full truncate text-center text-[11px] font-medium opacity-80" data-testid="dock-next-label">{next ?? t("nothingNext")}</span>
        </button>
      </nav>

      <BottomSheet open={sheet} onClose={() => setSheet(false)} title={isLive ? t("screensPanel") : t("preview")} dark testId="screens-sheet">
        <Screens c={c} sermon={sermon} liveBits={liveBits} tab={tab} setTab={setTab} />
      </BottomSheet>
    </div>
  );
}

/** ⋮ menu for the few actions that don't fit on a narrow phone. */
function MoreMenu({ children }: { children: React.ReactNode }) {
  const t = useT();
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!open) return;
    const onDown = (e: PointerEvent) => { if (!ref.current?.contains(e.target as Node)) setOpen(false); };
    document.addEventListener("pointerdown", onDown);
    return () => document.removeEventListener("pointerdown", onDown);
  }, [open]);
  return (
    <div className="relative min-[380px]:hidden" ref={ref}>
      <button className="flex h-10 w-8 items-center justify-center rounded-full hover:bg-stone-100" onClick={() => setOpen(!open)} aria-label={t("more")} aria-expanded={open} data-testid="more-menu">
        <EllipsisVertical className="h-5 w-5" />
      </button>
      {open && <div className="absolute right-0 top-full z-40 mt-1 w-52 rounded-xl border border-stone-200 bg-surface p-1 shadow-lg" onClick={() => setOpen(false)}>{children}</div>}
    </div>
  );
}
