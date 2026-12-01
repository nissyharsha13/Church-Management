"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { ExternalLink, Loader2, Mic, MicOff, Plug, Radio, Square, Users, Video } from "lucide-react";
import { db, getSettings } from "@/lib/db";
import type { Sermon } from "@/modules/sermons/types";
import { buildChapters } from "./chapters";
import { broadcastDescription, broadcastTitle } from "./description";
import { loadObsConnection, type Obs } from "./useObs";
import { diagnosePresentation, OBS_SCENE, presentationUrl, type PresentationDiagnosis, type useObsRelay } from "./obsRelay";
import { HelpButton } from "./HelpGuide";
import { ApiError, explain, youtube, type BroadcastStatus, type YouTubeStatus } from "./youtubeClient";

export type LivePhase = "idle" | "starting" | "live" | "ending" | "ended";

/**
 * "Go live" / "End stream" across YouTube (broadcast) and OBS (the encoder).
 * Works without OBS control too: the operator starts streaming in OBS by hand.
 */
export function useLiveStream(sermon: Sermon, getEvents: () => { t: number; kind: string; label: string }[], obs: Obs) {
  const [yt, setYt] = useState<YouTubeStatus | null>(null);
  const [status, setStatus] = useState<BroadcastStatus | null>(null);
  const [phase, setPhase] = useState<LivePhase>("idle");
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const broadcastId = sermon.youtube?.broadcastId ?? null;
  const cancel = useRef(false);

  useEffect(() => { youtube.status().then(setYt).catch(() => setYt({ configured: false, connected: false, channel: null })); }, []);

  const refresh = useCallback(async (id: string) => {
    try {
      const s = await youtube.broadcast(id);
      setStatus(s);
      return s;
    } catch (e) {
      setError(explain(e));
      return null;
    }
  }, []);

  // Poll broadcast state (faster while starting).
  useEffect(() => {
    if (!broadcastId || !yt?.connected) return;
    const first = setTimeout(() => { void refresh(broadcastId); }, 0);
    const id = setInterval(() => { void refresh(broadcastId); }, phase === "starting" ? 3000 : 10000);
    return () => { clearTimeout(first); clearInterval(id); };
  }, [broadcastId, yt?.connected, phase, refresh]);

  const ytLive = status?.lifeCycleStatus === "live" || status?.lifeCycleStatus === "liveStarting";
  const isLive = ytLive || obs.stream.active;

  // Latest OBS state, so a running "Go live" sees OBS being connected or started meanwhile.
  const obsRef = useRef(obs);
  useEffect(() => { obsRef.current = obs; }, [obs]);

  /** The sermon's broadcast if it can still go live; otherwise a fresh one (never auto-start: Go live is explicit). */
  const ensureBroadcast = useCallback(async () => {
    if (!yt?.connected) throw new Error("Connect the church's YouTube channel in Settings first.");
    let id = broadcastId;
    if (id) {
      setMessage("Checking the YouTube broadcast…");
      const cur = await youtube.broadcast(id).catch((e) => {
        if (e instanceof ApiError && e.status === 404) return null;
        throw e;
      });
      // An ended (complete) or deleted broadcast can never be restarted.
      if (!cur || cur.lifeCycleStatus === "complete" || cur.lifeCycleStatus === "revoked") id = null;
      else setStatus(cur);
    }
    if (!id) {
      setMessage("Creating the YouTube broadcast…");
      const church = await getSettings();
      const b = await youtube.createBroadcast({
        title: broadcastTitle(sermon, church),
        description: broadcastDescription(sermon, church),
        scheduledStart: new Date().toISOString(),
        privacy: church.streamPrivacy,
        autoStart: false,
      });
      await db.sermons.update(sermon.id, { youtube: { broadcastId: b.id, url: b.url, studioUrl: b.studioUrl, privacy: b.privacy, scheduledStart: b.scheduledStart } });
      id = b.id;
    }
    return id;
  }, [broadcastId, yt?.connected, sermon]);

  /** Load the YouTube key into OBS and start it streaming (the broadcast is not public yet). */
  const startEncoder = useCallback(async () => {
    const o = obsRef.current;
    if (o.status !== "connected") throw new Error("OBS isn't connected — press “Connect OBS” (OBS must be open on this computer).");
    setMessage("Loading the YouTube key into OBS…");
    const ingest = await youtube.ingest();
    await o.setYouTubeTarget(ingest.rtmpsServer, ingest.key);
    if (!o.stream.active) { setMessage("Starting OBS streaming…"); await o.startStream(); }
  }, []);

  /** Step 1: OBS starts sending to YouTube; check "What YouTube sees" before going public. */
  const startObs = useCallback(async () => {
    setError(null);
    setPhase("starting");
    try {
      if (yt?.connected) await ensureBroadcast();
      await startEncoder();
      setPhase("idle");
      setMessage(null);
    } catch (e) {
      setPhase("idle");
      setMessage(null);
      setError(explain(e));
    }
  }, [yt?.connected, ensureBroadcast, startEncoder]);

  /** Step 2: make the YouTube broadcast public (starts OBS first if needed). */
  const goLive = useCallback(async () => {
    setError(null);
    cancel.current = false;
    setPhase("starting");
    try {
      const id = await ensureBroadcast();
      if (obsRef.current.status === "connected" && !obsRef.current.stream.active) await startEncoder();
      // Wait for YouTube to receive video, then go live.
      const deadline = Date.now() + 120_000;
      for (;;) {
        if (cancel.current) { setPhase("idle"); setMessage(null); return; }
        const s = await refresh(id);
        if (s && (s.lifeCycleStatus === "live" || s.lifeCycleStatus === "liveStarting")) break;
        if (s?.streamStatus === "active") {
          setMessage("YouTube is receiving video — going live…");
          try {
            await youtube.transition(id, "live");
            await refresh(id);
            break;
          } catch (e) {
            // Right after video arrives YouTube can still refuse for a few seconds; retry.
            if (!(e instanceof ApiError && e.code === "no_signal")) throw e;
          }
        } else {
          const o = obsRef.current;
          setMessage(
            o.status !== "connected"
              ? "Waiting for video. OBS isn't connected to the console: press “Connect OBS”, or click “Start Streaming” in OBS."
              : !o.stream.active
                ? "Waiting for OBS to start streaming…"
                : "OBS is streaming — waiting for YouTube to receive the video (10–30 seconds)…",
          );
        }
        if (Date.now() > deadline) {
          const o = obsRef.current;
          throw new Error(
            o.status !== "connected"
              ? "No video reached YouTube in 2 minutes. OBS isn't connected to the console — connect it (Settings → Live streaming → OBS), or start streaming in OBS, then press Go live again."
              : !o.stream.active
                ? "OBS didn't start streaming. Check OBS for an error, then press Go live again."
                : "OBS is streaming but YouTube received no video in 2 minutes. In Settings press “Send YouTube key to OBS”, check the internet, then press Go live again.",
          );
        }
        await new Promise((r) => setTimeout(r, 3000));
      }
      setPhase("live");
      setMessage(null);
    } catch (e) {
      setPhase("idle");
      setMessage(null);
      setError(explain(e));
    }
  }, [ensureBroadcast, startEncoder, refresh]);

  const endStream = useCallback(async () => {
    cancel.current = true;
    setError(null);
    setPhase("ending");
    try {
      if (broadcastId && yt?.connected) {
        const s = status ?? (await refresh(broadcastId));
        if (s && s.lifeCycleStatus !== "complete") await youtube.transition(broadcastId, "complete");
        // Chapters from what was shown on screen (needs the actual start time).
        const fresh = await refresh(broadcastId);
        const startIso = fresh?.actualStart ?? s?.actualStart;
        if (startIso) {
          const lines = buildChapters(getEvents(), Date.parse(startIso));
          if (lines.length) await youtube.chapters(broadcastId, lines).catch(() => {});
        }
      }
      if (obs.status === "connected" && obs.stream.active) await obs.stopStream().catch(() => {});
      setPhase("ended");
    } catch (e) {
      setPhase(isLive ? "live" : "idle");
      setError(explain(e));
    }
  }, [broadcastId, yt?.connected, status, refresh, getEvents, obs, isLive]);

  return { yt, status, phase, message, error, isLive, ytLive, startObs, goLive, endStream, cancelStart: () => { cancel.current = true; } };
}

export type LiveStream = ReturnType<typeof useLiveStream>;

const STATE_LABEL: Record<string, string> = {
  created: "Scheduled", ready: "Ready", testing: "Testing", liveStarting: "Starting", live: "LIVE", complete: "Ended", revoked: "Removed",
};

/** Console panel: one place for YouTube + OBS during the service. */
/**
 * "What YouTube sees" tab: YouTube status, OBS connection, the presentation
 * inside OBS, OBS's program picture, scenes and mics.
 */
export function ObsSection({ live, obs, sermon, presentation }: { live: LiveStream; obs: Obs; sermon: Sermon; presentation?: ReturnType<typeof useObsRelay> }) {
  const s = live.status;
  const signal = s?.streamStatus === "active" ? `Receiving video · ${s.health}` : s ? "No video yet" : "—";
  return (
    <div className="space-y-3 text-sm" data-testid="stream-panel">
        {/* YouTube */}
        <div className="flex items-center gap-2 text-[10px] font-semibold uppercase tracking-wide text-slate-500">
          YouTube<HelpButton guide="youtube" dark className="-my-1" />
        </div>
        {!live.yt ? <Loader2 className="h-4 w-4 animate-spin text-slate-500" /> : !live.yt.connected ? (
          <p className="text-slate-400" data-testid="stream-yt-missing">
            {live.yt.canManage
              ? <>The church&apos;s YouTube channel isn&apos;t connected — <Link className="text-gold-300 underline" href="/app/settings">connect it in Settings</Link>.</>
              : <>The church&apos;s YouTube channel isn&apos;t connected yet — ask your Admin to connect it in Settings.</>}
            {" "}You can still stream from OBS by hand.
          </p>
        ) : (
          <div className="space-y-1.5" data-testid="stream-youtube">
            <div className="flex items-center justify-between gap-2">
              <span className="truncate text-slate-300">{live.yt.channel?.title}</span>
              {sermon.youtube && <a className="flex items-center gap-1 text-xs text-gold-300 underline" href={sermon.youtube.url} target="_blank" rel="noreferrer"><ExternalLink className="h-3 w-3" />Watch</a>}
            </div>
            {!sermon.youtube ? (
              <p className="text-xs text-slate-500">No broadcast yet — “Go live” creates one from this sermon.</p>
            ) : (
              <div className="grid grid-cols-3 gap-2 text-xs">
                <Stat label="YouTube" value={s ? STATE_LABEL[s.lifeCycleStatus] ?? s.lifeCycleStatus : "…"} hot={live.ytLive} />
                <Stat label="Signal" value={signal} warn={!!s && s.streamStatus === "active" && s.health === "bad"} />
                <Stat label="Viewers" value={s?.viewers != null ? String(s.viewers) : "—"} icon={<Users className="h-3 w-3" />} />
              </div>
            )}
          </div>
        )}

        {/* OBS */}
        <div className="space-y-2 border-t border-slate-800 pt-3" data-testid="stream-obs">
          <div className="flex items-center gap-2 text-xs">
            <span className={`h-2 w-2 rounded-full ${obs.status === "connected" ? "bg-emerald-500" : obs.status === "connecting" ? "bg-amber-400" : "bg-slate-600"}`} />
            <span className="text-slate-300">OBS</span>
            <HelpButton guide="obs" dark className="-my-1" />
            {obs.status === "connected" ? (
              <span className="text-slate-500">{obs.stream.active ? `streaming · ${obs.stream.kbps} kbps · ${obs.stream.droppedPct.toFixed(1)}% dropped` : "ready"}</span>
            ) : (
              <button className="ml-auto flex items-center gap-1 rounded bg-slate-800 px-2 py-1 text-slate-200 hover:bg-slate-700" onClick={() => obs.connect()} data-testid="obs-connect">
                <Plug className="h-3 w-3" />{obs.status === "connecting" ? "Connecting…" : "Connect OBS"}
              </button>
            )}
          </div>
          {obs.status === "error" && <p className="text-xs text-red-400">{obs.error}</p>}
          {obs.status === "connected" && presentation && <PresentationStatus p={presentation} obs={obs} />}
          {obs.status === "connected" && (
            <ObsPreview src={obs.preview} scene={obs.currentScene} />
          )}
          {obs.status === "connected" && obs.scenes.length > 0 && (
            <div className="flex flex-wrap gap-1" role="group" aria-label="OBS scenes">
              {obs.scenes.map((sc) => (
                <button key={sc} onClick={() => obs.setScene(sc)} data-testid="obs-scene"
                  className={`flex items-center gap-1 rounded px-2 py-1 text-xs ${sc === obs.currentScene ? "bg-red-600 font-semibold text-white" : "bg-slate-800 text-slate-200 hover:bg-slate-700"}`}>
                  <Video className="h-3 w-3" />{sc}
                </button>
              ))}
            </div>
          )}
          {obs.status === "connected" && obs.audio.length > 0 && (
            <div className="space-y-1" aria-label="Microphones">
              {obs.audio.map((a) => (
                <div key={a.name} className="flex items-center gap-2" data-testid="obs-audio">
                  <button onClick={() => obs.toggleMute(a.name)} className={`rounded p-1 ${a.muted ? "bg-red-900/60 text-red-300" : "bg-slate-800 text-slate-200"}`} aria-label={`${a.muted ? "Unmute" : "Mute"} ${a.name}`}>
                    {a.muted ? <MicOff className="h-3.5 w-3.5" /> : <Mic className="h-3.5 w-3.5" />}
                  </button>
                  <span className="w-28 truncate text-xs text-slate-300">{a.name}</span>
                  <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-slate-800">
                    <div className={`h-full rounded-full transition-[width] duration-100 ${a.muted ? "bg-slate-600" : (obs.levels[a.name] ?? 0) > 0.9 ? "bg-red-500" : (obs.levels[a.name] ?? 0) > 0.7 ? "bg-amber-400" : "bg-emerald-500"}`}
                      style={{ width: `${Math.round((obs.levels[a.name] ?? 0) * 100)}%` }} />
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {live.message && <p className="text-xs text-slate-300" role="status">{live.message}</p>}
        {live.error && <p className="text-xs text-red-400" role="alert">{live.error}</p>}
    </div>
  );
}

/**
 * The one stream button (title bar): Start OBS → Go live → End live.
 * After the sermon ends it counts down 5 minutes, then ends the live by itself.
 */
export function StreamButton({ live, obs, sermonEnded }: { live: LiveStream; obs: Obs; sermonEnded: boolean }) {
  const ytConnected = !!live.yt?.connected;
  const streaming = live.ytLive || obs.stream.active;
  const [left, setLeft] = useState<number | null>(null);
  const endRef = useRef(live.endStream);
  useEffect(() => { endRef.current = live.endStream; }, [live.endStream]);

  // Sermon ended while live: 5-minute countdown, then end automatically.
  const counting = sermonEnded && streaming && live.phase !== "ending" && live.phase !== "ended";
  useEffect(() => {
    if (!counting) return;
    const deadline = Date.now() + AUTO_END_MS;
    const tick = () => {
      const ms = deadline - Date.now();
      setLeft(Math.max(0, ms));
      if (ms <= 0) { clearInterval(id); void endRef.current(); }
    };
    const id = setInterval(tick, 1000);
    const first = setTimeout(tick, 0);
    return () => { clearInterval(id); clearTimeout(first); setLeft(null); };
  }, [counting]);

  const base = "btn whitespace-nowrap font-semibold";
  if (live.phase === "starting") {
    return (
      <span className="flex items-center gap-1">
        <button className={`${base} bg-red-600 text-white`} disabled data-testid="stream-button"><Loader2 className="h-4 w-4 animate-spin" />Starting…</button>
        <button className="btn text-stone-500 hover:bg-stone-100" onClick={live.cancelStart}>Cancel</button>
      </span>
    );
  }
  if (live.phase === "ending") return <button className={`${base} border border-red-300 text-red-700`} disabled data-testid="stream-button"><Loader2 className="h-4 w-4 animate-spin" />Ending…</button>;
  if (streaming) {
    if (!live.ytLive && ytConnected) {
      return (
        <button className={`${base} bg-red-600 text-white hover:bg-red-500`} onClick={live.goLive} data-testid="stream-button" title="OBS is sending; YouTube viewers don't see it yet">
          <Radio className="h-4 w-4" />Go live on YouTube
        </button>
      );
    }
    return (
      <button className={`${base} border border-red-400 bg-red-50 text-red-700 hover:bg-red-100`} data-testid="stream-button"
        onClick={() => (counting || confirm(live.ytLive ? "End the YouTube live now?" : "Stop OBS streaming?")) && live.endStream()}>
        <Square className="h-4 w-4" />{live.ytLive ? "End live" : "Stop OBS"}{left !== null && <span className="tabular-nums" data-testid="auto-end">· {formatClock(left)}</span>}
      </button>
    );
  }
  return (
    <button className={`${base} border border-stone-300 bg-surface text-stone-800 hover:bg-stone-50`} onClick={live.startObs} disabled={sermonEnded} data-testid="stream-button"
      title="OBS starts sending to YouTube; check “What YouTube sees”, then Go live">
      <Video className="h-4 w-4" />Start OBS
    </button>
  );
}

const AUTO_END_MS = 5 * 60_000;
function formatClock(ms: number) {
  const s = Math.ceil(ms / 1000);
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;
}

/** Is the presentation inside OBS set up, alive, and on the stream? With one-click fixes. */
function PresentationStatus({ p, obs }: { p: ReturnType<typeof useObsRelay>; obs: Obs }) {
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const [diag, setDiag] = useState<PresentationDiagnosis | null>(null);
  const run = async (fn: () => Promise<unknown>) => {
    setBusy(true); setErr(null);
    try { await fn(); } catch (e) { setErr((e as Error).message); } finally { setBusy(false); }
  };
  const btn = "rounded bg-slate-800 px-2 py-0.5 text-slate-200 hover:bg-slate-700 disabled:opacity-50";
  let line: React.ReactNode;
  if (p.health === "missing") {
    line = <><span className="text-amber-300">The presentation isn’t in OBS yet.</span><button className={btn} disabled={busy} onClick={() => run(p.install)} data-testid="presentation-install">Add to OBS</button></>;
  } else if (p.health === "ok" && !p.receiving) {
    line = (
      <>
        <span className="text-amber-300">Presentation in OBS isn’t answering yet…</span>
        <button className={btn} disabled={busy} onClick={() => run(p.reload)}>Reload it</button>
        <button className={btn} onClick={() => window.open(presentationUrl(window.location.origin, loadObsConnection()), "_blank")} title="Opens the same page OBS loads. If it answers here but not in OBS, OBS's built-in browser is the problem.">Test in Chrome</button>
        <button className={btn} disabled={busy} onClick={() => run(async () => setDiag(await diagnosePresentation(obs, window.location.origin)))} data-testid="presentation-diagnose">Diagnose</button>
        <button className={btn} disabled={busy} onClick={() => run(async () => { await p.install(); setDiag(await diagnosePresentation(obs, window.location.origin)); })}>Repair</button>
      </>
    );
  } else if (p.health === "ok") {
    line = obs.currentScene === OBS_SCENE
      ? <span className="text-emerald-400">✓ Presentation in OBS · on the stream</span>
      : <><span className="text-slate-300">✓ Presentation in OBS, but the stream shows “{obs.currentScene}”.</span><button className={btn} onClick={() => obs.setScene(OBS_SCENE)} data-testid="presentation-show">Show it</button></>;
  } else {
    line = <span className="text-slate-500">Checking the presentation in OBS…</span>;
  }
  return (
    <div className="text-xs" data-testid="presentation-status">
      <div className="flex flex-wrap items-center gap-2">{line}</div>
      {err && <p className="mt-1 text-red-400">{err}</p>}
      {diag && <Diagnosis d={diag} />}
    </div>
  );
}

function obsMajor(v: string) { return Number.parseInt(v, 10) || 0; }

function Diagnosis({ d }: { d: PresentationDiagnosis }) {
  const row = (good: boolean, text: string) => <li className={good ? "text-emerald-400" : "text-amber-300"}>{good ? "✓" : "✗"} {text}</li>;
  return (
    <div className="mt-2 space-y-1.5 rounded-md bg-slate-950/60 p-2" data-testid="presentation-diagnosis">
      <div className="text-slate-400">OBS {d.obsVersion} · {d.platform}</div>
      <ul className="space-y-0.5">
        {row(d.inScene, d.inScene ? `In the “${OBS_SCENE}” scene` : `Not in the “${OBS_SCENE}” scene`)}
        {d.inScene && row(d.visible, d.visible ? "Visible" : "Hidden (eye icon off in OBS)")}
        {d.inScene && row(d.onTop, d.onTop ? "On top of the camera" : "Under another source")}
        {row(obsMajor(d.obsVersion) >= 31, obsMajor(d.obsVersion) >= 31 ? `OBS ${d.obsVersion}` : `OBS ${d.obsVersion} is too old for the presentation — update OBS to 31 or newer (obsproject.com)`)}
        {row(Math.abs(d.canvasWidth / d.canvasHeight - 16 / 9) < 0.02, Math.abs(d.canvasWidth / d.canvasHeight - 16 / 9) < 0.02 ? `OBS canvas ${d.canvasWidth}×${d.canvasHeight}` : `OBS canvas is ${d.canvasWidth}×${d.canvasHeight}, not 16:9 — OBS → Settings → Video → Base and Output 1920×1080`)}
        {d.inScene && row(d.fillsFrame && d.width === d.canvasWidth && d.height === d.canvasHeight, d.fillsFrame ? "Fills the frame exactly" : "Doesn’t fit the frame (stretched or cut) — press Repair")}
        {d.cameras.length === 0 && row(false, `No camera in the “${OBS_SCENE}” scene — add your camera there in OBS (Sources → + → Video Capture Device)`)}
        {d.cameras.map((c) => row(c.fills, c.fills ? `Camera “${c.name}” fills the frame` : `Camera “${c.name}” is smaller than the frame — press Repair`))}
        {row(d.urlOk, d.urlOk ? "Address is correct" : "Address is out of date")}
      </ul>
      <div className="break-all text-[10px] text-slate-500">{d.url}</div>
      <div className="text-slate-400">What the presentation source draws in OBS:</div>
      <div className="aspect-video overflow-hidden rounded bg-[repeating-conic-gradient(#334155_0_25%,#1e293b_0_50%)] bg-[length:16px_16px] ring-1 ring-slate-700">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        {d.shot ? <img src={d.shot} alt="Presentation source in OBS" className="h-full w-full object-contain" /> : <div className="flex h-full items-center justify-center text-slate-500">No picture</div>}
      </div>
      <div className="text-slate-500">Checkered = transparent (the page drew nothing). Please send a screenshot of this box.</div>
    </div>
  );
}

/** Thumbnail of OBS's program output, with a warning when it is black. */
function ObsPreview({ src, scene }: { src: string | null; scene: string | null }) {
  const [dark, setDark] = useState(false);
  useEffect(() => {
    if (!src) return;
    let alive = true;
    const img = new Image();
    img.onload = () => {
      const c = document.createElement("canvas");
      c.width = 32; c.height = 18;
      const ctx = c.getContext("2d");
      if (!ctx) return;
      ctx.drawImage(img, 0, 0, 32, 18);
      const d = ctx.getImageData(0, 0, 32, 18).data;
      let sum = 0;
      for (let i = 0; i < d.length; i += 4) sum += d[i] + d[i + 1] + d[i + 2];
      if (alive) setDark(sum / (d.length / 4) / 3 < 8); // average brightness out of 255
    };
    img.src = src;
    return () => { alive = false; };
  }, [src]);
  return (
    <div data-testid="obs-preview">
      <div className="mb-1 flex items-center justify-between text-[10px] uppercase tracking-wide text-slate-500">
        <span>What YouTube sees · OBS</span><span className="normal-case tracking-normal">{scene}</span>
      </div>
      <div className="aspect-video overflow-hidden rounded-md bg-black ring-1 ring-slate-700">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        {src ? <img src={src} alt="OBS program output" className="h-full w-full object-contain" /> : <div className="flex h-full items-center justify-center text-xs text-slate-600">No preview</div>}
      </div>
      {src && dark && (
        <p className="mt-1 text-xs text-amber-300" data-testid="obs-black-warning">
          OBS is sending a black picture. In OBS, add a camera / screen capture to “{scene}”, and on a Mac allow OBS in System Settings → Privacy &amp; Security → Camera and Screen Recording.
        </p>
      )}
    </div>
  );
}

function Stat({ label, value, hot, warn, icon }: { label: string; value: string; hot?: boolean; warn?: boolean; icon?: React.ReactNode }) {
  return (
    <div className="rounded-md bg-slate-800/70 px-2 py-1.5">
      <div className="text-[10px] uppercase tracking-wide text-slate-500">{label}</div>
      <div className={`flex items-center gap-1 truncate font-semibold ${hot ? "text-red-400" : warn ? "text-amber-300" : "text-slate-100"}`}>{icon}{value}</div>
    </div>
  );
}
