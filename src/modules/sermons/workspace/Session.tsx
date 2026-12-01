"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import { ArrowLeft, Pencil, Play, Square } from "lucide-react";
import type { ChurchSettings } from "@/lib/db";
import { useT } from "@/lib/i18n";
import { useCan } from "@/lib/session";
import { useCompact, useWakeLock } from "@/lib/useMedia";
import type { MediaItem } from "@/modules/media/types";
import { useController, type Controller } from "@/modules/presenter/useController";
import type { Sermon } from "@/modules/sermons/types";
import { StreamButton, useLiveStream } from "@/modules/streaming/LiveStream";
import { useObsRelay } from "@/modules/streaming/obsRelay";
import { useObs } from "@/modules/streaming/useObs";
import { UserMenu } from "@/components/UserMenu";
import { Notes } from "./Notes";
import { Screens, type LiveBits, type ScreenTab } from "./Screens";
import { CompactSession } from "./CompactSession";
import { Indicators, Timer } from "./StatusBits";
import { Toolbar, type Menu, type PrayerChoice } from "./Toolbar";

interface Props { sermon: Sermon; settings: ChurchSettings; media: MediaItem[]; onEdit: () => void; onStart: () => void; onPlan: () => void }

/** Plan mode: the same layout, rehearsing — nothing reaches the screens, OBS or YouTube. */
export function PlanSession(props: Props) {
  const c = useController(props.sermon, props.settings, props.media, { rehearsal: true });
  return <SessionLayout {...props} c={c} liveBits={null} />;
}

/** Live mode: screens, OBS and YouTube connected. */
export function LiveSession(props: Props) {
  const c = useController(props.sermon, props.settings, props.media);
  // OBS connects automatically on computers where it was set up in Settings.
  const [obsAuto] = useState(() => { try { return !!localStorage.getItem("obs:connection"); } catch { return false; } });
  const obs = useObs({ autoConnect: obsAuto });
  const live = useLiveStream(props.sermon, c.getEvents, obs);
  const presentation = useObsRelay(obs, props.settings, c.mediaStatus);
  // Phones dim and lock after a minute; keep the screen on while the service runs (D-025).
  useWakeLock(c.phase !== "ended");
  return <SessionLayout {...props} c={c} liveBits={{ obs, live, presentation }} />;
}

function SessionLayout({ sermon, settings, c, liveBits, onEdit, onStart, onPlan }: Props & { c: Controller; liveBits: LiveBits | null }) {
  const t = useT();
  const can = useCan();
  const compact = useCompact();
  const [menu, setMenu] = useState<Menu>(null);
  const [tab, setTab] = useState<ScreenTab>("stream");
  const [keys, setKeys] = useState(false);
  const [prayer, setPrayer] = useState<PrayerChoice>({ topic: { te: "", en: "" }, leader: settings.pastorName || sermon.speaker });
  const { actions } = c;
  const isLive = !!liveBits;
  const ended = c.phase === "ended";

  const togglePrayer = useCallback(() => {
    const wasActive = c.state.scene.kind === "prayer";
    actions.toggleTool("prayer", () => actions.prayer(prayer.topic, prayer.leader.trim()));
    setMenu(wasActive ? null : "prayer");
  }, [actions, c.state.scene.kind, prayer]);

  // Keyboard & presentation clicker (clickers send PageUp/PageDown).
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const el = e.target as HTMLElement;
      if (el.tagName === "INPUT" || el.tagName === "TEXTAREA" || el.tagName === "SELECT" || e.metaKey || e.ctrlKey || e.altKey) return;
      const k = e.key;
      if (["ArrowRight", "PageDown", " "].includes(k)) { e.preventDefault(); actions.gotoSlide(1); }
      else if (["ArrowLeft", "PageUp"].includes(k)) { e.preventDefault(); actions.gotoSlide(-1); }
      else if (k === "b" || k === "B" || k === ".") actions.toggleTool("blank", actions.blank);
      else if (k === "l" || k === "L") actions.toggleTool("logo", actions.logo);
      else if (k === "c" || k === "C") actions.toggleTool("camera", actions.camera);
      else if (k === "t" || k === "T") actions.toggleTool("title", actions.title);
      else if (k === "r" || k === "R") togglePrayer();
      else if (k === "Escape") actions.clear();
      else if (k === "n" || k === "N" || k === "ArrowDown") { e.preventDefault(); c.setPointIndex(Math.min(sermon.points.length - 1, c.pointIndex + 1)); }
      else if (k === "p" || k === "P" || k === "ArrowUp") { e.preventDefault(); c.setPointIndex(Math.max(0, c.pointIndex - 1)); }
      else if (/^[1-9]$/.test(k)) {
        const pid = sermon.points[c.pointIndex]?.id;
        const cue = sermon.verses.filter((v) => v.pointId === pid)[+k - 1];
        if (cue) void actions.showVerseCue(cue);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [actions, c, sermon.points, sermon.verses, togglePrayer]);

  const endSermon = async () => {
    if (!confirm(t("endSermonConfirm"))) return;
    await actions.end();
  };
  const leave = (e: React.MouseEvent) => {
    if (isLive && !ended && !confirm(t("leaveLive"))) e.preventDefault();
  };

  if (compact) {
    return <CompactSession sermon={sermon} settings={settings} c={c} liveBits={liveBits} onEdit={onEdit} onStart={onStart} onPlan={onPlan}
      menu={menu} setMenu={setMenu} prayer={prayer} setPrayer={setPrayer} tab={tab} setTab={setTab} endSermon={endSermon} leave={leave} />;
  }

  return (
    <div className="flex h-dvh flex-col bg-stone-100 text-stone-900" data-mode={isLive ? "live" : "plan"} data-layout="wide">
      {/* Title bar */}
      <header className="flex shrink-0 flex-wrap items-center gap-2 border-b border-stone-200 bg-surface px-3 py-2">
        <Link href="/app" onClick={leave} className="btn-ghost px-2" aria-label={t("back")}><ArrowLeft className="h-4 w-4" /></Link>
        <div className="min-w-[14rem] flex-1">
          <div className="flex items-center gap-2">
            <span className="truncate text-lg font-semibold" data-testid="sermon-title">{sermon.title || "Untitled"}</span>
            {!isLive && <span className="rounded-full bg-stone-100 px-2 py-0.5 text-xs font-semibold text-stone-500">{t("planMode")}</span>}
            {ended && <span className="rounded-full bg-emerald-100 px-2 py-0.5 text-xs font-semibold text-emerald-700" data-testid="sermon-ended">{t("sermonEnded")}</span>}
          </div>
          <div className="truncate text-xs text-stone-500">{sermon.date} · {sermon.serviceName}{sermon.speaker ? ` · ${sermon.speaker}` : ""}</div>
        </div>
        <UserMenu compact />
        {isLive && liveBits && <Indicators c={c} bits={liveBits} onTab={setTab} />}
        {isLive && <Timer c={c} targetMin={settings.sermonTargetMin} />}
        {isLive && liveBits && <StreamButton live={liveBits.live} obs={liveBits.obs} sermonEnded={ended} />}
        {!isLive && (
          <>
            {can.edit && <button className="btn-secondary" onClick={onEdit} data-testid="mode-edit"><Pencil className="h-4 w-4" />{t("edit")}</button>}
            {can.live && <button className="btn-primary px-5" onClick={onStart} data-testid="mode-start"><Play className="h-4 w-4" />{t("start")}</button>}
          </>
        )}
        {isLive && !ended && <button className="btn border border-red-300 text-red-700 hover:bg-red-50" onClick={endSermon} data-testid="end-sermon"><Square className="h-4 w-4" />{t("endSession")}</button>}
        {isLive && ended && <button className="btn-secondary" onClick={onPlan} data-testid="back-to-plan">{t("backToPlan")}</button>}
      </header>

      <Toolbar c={c} sermon={sermon} settings={settings} menu={menu} setMenu={setMenu} prayer={prayer} setPrayer={setPrayer} showKeys={() => setKeys(!keys)} />
      {keys && <ShortcutHelp onClose={() => setKeys(false)} />}

      <div className="grid min-h-0 flex-1 grid-cols-[minmax(0,1fr)_minmax(300px,40%)] lg:grid-cols-[minmax(0,1fr)_minmax(380px,34%)]">
        <div className="min-h-0 overflow-y-auto p-4"><Notes sermon={sermon} c={c} /></div>
        <aside className="theme-fixed flex min-h-0 flex-col overflow-hidden bg-slate-900 text-slate-100">
          <Screens c={c} sermon={sermon} liveBits={liveBits} tab={tab} setTab={setTab} />
        </aside>
      </div>
    </div>
  );
}

function ShortcutHelp({ onClose }: { onClose: () => void }) {
  const rows: [string, string][] = [
    ["→ / PageDown / Space", "Next slide → next verse"],
    ["← / PageUp", "Previous slide"],
    ["1 – 9", "Verse N of the current point"],
    ["↓ / N   ↑ / P", "Next / previous point"],
    ["B or .", "Blank (again = back)"],
    ["L", "Logo (again = back)"],
    ["T", "Title (again = back)"],
    ["R", "Prayer (again = back)"],
    ["C", "Camera (again = back)"],
    ["Esc", "Clear (camera / logo)"],
  ];
  return (
    <div className="shrink-0 border-b border-stone-200 bg-surface px-4 py-3 text-sm" onClick={onClose}>
      <div className="grid grid-cols-1 gap-x-8 gap-y-1 sm:grid-cols-3">
        {rows.map(([k, v]) => <div key={k}><kbd className="rounded bg-stone-100 px-1.5 py-0.5 text-xs">{k}</kbd> <span className="text-stone-500">{v}</span></div>)}
      </div>
    </div>
  );
}
