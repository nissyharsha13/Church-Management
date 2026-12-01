"use client";

import { useEffect, useRef, useState } from "react";
import { Camera, Maximize2, MonitorUp } from "lucide-react";
import { useT } from "@/lib/i18n";
import { formatTime } from "@/modules/media/types";
import { Stage } from "@/modules/presenter/Stage";
import { listCameras, useCameraStream } from "@/modules/presenter/useCamera";
import type { Controller } from "@/modules/presenter/useController";
import type { Scene } from "@/modules/presenter/protocol";
import { ObsSection, type LiveStream } from "@/modules/streaming/LiveStream";
import type { useObsRelay } from "@/modules/streaming/obsRelay";
import type { Obs } from "@/modules/streaming/useObs";
import type { Sermon } from "@/modules/sermons/types";

export type ScreenTab = "stream" | "presentation";
export interface LiveBits { obs: Obs; live: LiveStream; presentation: ReturnType<typeof useObsRelay> }

/** Right column. Plan: a rehearsal preview. Live: "What YouTube sees" (OBS) and "Presentation" (hall screen) tabs. */
export function Screens({ c, sermon, liveBits, tab, setTab }: { c: Controller; sermon: Sermon; liveBits: LiveBits | null; tab: ScreenTab; setTab: (t: ScreenTab) => void }) {
  const t = useT();
  if (!liveBits) {
    return (
      <div className="space-y-3 p-4" data-testid="screens">
        <div className="text-xs font-semibold uppercase tracking-wide text-slate-400">{t("preview")}</div>
        <Monitor c={c} audience="stream" />
        <p className="text-xs leading-relaxed text-slate-400">{t("rehearsalHint")}</p>
      </div>
    );
  }
  const tabs: [ScreenTab, string][] = [["stream", t("whatYouTubeSees")], ["presentation", t("presentationTab")]];
  return (
    <div className="flex min-h-0 flex-col" data-testid="screens">
      <div className="flex shrink-0 border-b border-slate-800 px-2" role="tablist">
        {tabs.map(([id, label]) => (
          <button key={id} role="tab" aria-selected={tab === id} onClick={() => setTab(id)} data-testid={`tab-${id}`}
            className={`-mb-px border-b-2 px-3 py-2.5 text-sm font-semibold ${tab === id ? "border-gold-400 text-white" : "border-transparent text-slate-400 hover:text-slate-200"}`}>
            {label}
          </button>
        ))}
      </div>
      <div className="min-h-0 flex-1 overflow-y-auto p-4">
        {tab === "stream" ? (
          <div className="space-y-3">
            {liveBits.obs.status !== "connected" && (
              <>
                <div className="text-[10px] font-semibold uppercase tracking-wide text-slate-500">{t("onScreen")}</div>
                <Monitor c={c} audience="stream" />
              </>
            )}
            <ObsSection live={liveBits.live} obs={liveBits.obs} sermon={sermon} presentation={liveBits.presentation} />
          </div>
        ) : <PresentationTab c={c} />}
      </div>
    </div>
  );
}

/** The hall (projector) screen: open its window, camera options, and what it shows now. */
function PresentationTab({ c }: { c: Controller }) {
  const t = useT();
  return (
    <div className="space-y-3 text-sm" data-testid="presentation-tab">
      <div className="flex flex-wrap items-center gap-2">
        <ScreenButton c={c} />
        {c.screenConnected && !c.screenFullscreen && <span className="text-xs text-amber-300">Press F in the screen window for full screen</span>}
      </div>
      <div className="text-[10px] font-semibold uppercase tracking-wide text-slate-500">{t("hallScreen")}</div>
      <Monitor c={c} audience="hall" />
      <label className="flex items-start gap-2 text-slate-200">
        <input type="checkbox" className="mt-1" checked={!!c.state.hallCamera} onChange={(e) => c.actions.setHallCamera(e.target.checked)} data-testid="hall-camera" />
        <span>{t("hallCamera")}<span className="block text-xs text-slate-400">{t("hallCameraHint")}</span></span>
      </label>
      <label className="flex items-center gap-2 text-slate-200">
        <input type="checkbox" checked={c.state.cameraOn} onChange={(e) => c.actions.setCameraOn(e.target.checked)} data-testid="camera-on" />{t("cameraBackground")}
      </label>
      {c.state.hallCamera && <CameraPicker c={c} />}
    </div>
  );
}

/** What a screen shows now (same renderer as the real screens). */
export function Monitor({ c, audience, className = "" }: { c: Controller; audience: "hall" | "stream"; className?: string }) {
  const wantsCamera = audience === "hall" && !!c.state.hallCamera && c.state.cameraOn;
  const { stream } = useCameraStream(wantsCamera, c.state.cameraDeviceId);
  return (
    <div className={`aspect-video overflow-hidden rounded-lg ring-1 ring-slate-700 ${className}`} data-testid="monitor">
      <Stage state={c.state} audience={audience} cameraStream={stream} renderMedia={(scene) => <MediaPreview c={c} scene={scene} />} />
    </div>
  );
}

function MediaPreview({ c, scene }: { c: Controller; scene: Extract<Scene, { kind: "media" }> }) {
  const m = c.mediaStatus?.nonce === scene.nonce ? c.mediaStatus : null;
  return (
    <div className="absolute inset-0 flex flex-col items-center justify-center gap-[3cqh] bg-neutral-900">
      {scene.source === "youtube" && (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={`https://i.ytimg.com/vi/${scene.youtubeId}/mqdefault.jpg`} alt="" className="absolute inset-0 h-full w-full object-cover opacity-40" />
      )}
      <div className="relative text-[7cqh] font-semibold">{m?.paused ? "⏸" : "▶"} {scene.title}</div>
      {m && m.duration > 0 && (
        <div className="relative h-[2cqh] w-3/4 rounded-full bg-surface/20"><div className="h-full rounded-full bg-gold-400" style={{ width: `${Math.min(100, (m.currentTime / m.duration) * 100)}%` }} /></div>
      )}
      {m && <div className="relative text-[5cqh] tabular-nums text-white/70">{formatTime(m.currentTime)} / {formatTime(m.duration)}</div>}
    </div>
  );
}

/** Opens the hall screen in its own window, on the second display when the browser can tell. */
export function ScreenButton({ c }: { c: Controller }) {
  const t = useT();
  const win = useRef<Window | null>(null);
  const open = async () => {
    if (win.current && !win.current.closed) { win.current.focus(); return; }
    let features = "popup,width=1280,height=720";
    try {
      const w = window as unknown as { getScreenDetails?: () => Promise<{ screens: ScreenDetailed[]; currentScreen: ScreenDetailed }> };
      if (w.getScreenDetails) {
        const d = await w.getScreenDetails();
        const other = d.screens.find((s) => s !== d.currentScreen);
        if (other) features = `popup,left=${other.availLeft},top=${other.availTop},width=${other.availWidth},height=${other.availHeight}`;
      }
    } catch { /* permission denied — open normally */ }
    win.current = window.open("/display", "church-display", features);
  };
  return (
    <button onClick={open} data-testid="open-screen"
      className={`btn border ${c.screenConnected ? "border-emerald-600 bg-emerald-950 text-emerald-200" : "border-gold-500 bg-gold-500 font-semibold text-stone-950 hover:bg-gold-400"}`}>
      <MonitorUp className="h-4 w-4" />
      {c.screenConnected ? <>{t("screenConnected")}{!c.screenFullscreen && <Maximize2 className="h-3 w-3 opacity-60" />}</> : t("openScreen")}
    </button>
  );
}
interface ScreenDetailed { availLeft: number; availTop: number; availWidth: number; availHeight: number }

function CameraPicker({ c }: { c: Controller }) {
  const t = useT();
  const [devices, setDevices] = useState<MediaDeviceInfo[]>([]);
  const [error, setError] = useState<string | null>(null);
  useEffect(() => { listCameras().then(setDevices); }, []);
  const labelled = devices.some((d) => d.label);
  const enable = async () => {
    try {
      const s = await navigator.mediaDevices.getUserMedia({ video: true });
      s.getTracks().forEach((tr) => tr.stop());
      setDevices(await listCameras());
      c.actions.setCameraOn(true);
      setError(null);
    } catch (e) { setError((e as Error).message); }
  };
  return (
    <div className="space-y-2 rounded-lg border border-slate-700 p-3">
      {error && <p className="text-xs text-red-400">{error}</p>}
      {!labelled && <button className="btn border border-slate-600 text-slate-200 hover:bg-slate-800" onClick={enable}><Camera className="h-4 w-4" />{t("enableCamera")}</button>}
      {labelled && (
        <select className="w-full rounded-lg border border-slate-700 bg-slate-950 px-2 py-1.5 text-sm" value={c.state.cameraDeviceId ?? ""} onChange={(e) => c.actions.setCameraDevice(e.target.value || null)} aria-label="Camera device">
          <option value="">Default camera</option>
          {devices.map((d, i) => <option key={d.deviceId} value={d.deviceId}>{d.label || `Camera ${i + 1}`}</option>)}
        </select>
      )}
    </div>
  );
}
