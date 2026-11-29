"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import type OBSWebSocketType from "obs-websocket-js/json";
import { ChurchLogo } from "@/components/ChurchLogo";
import { ChurchOverride } from "@/lib/church/useChurch";
import { withDefaults, type ChurchSettings } from "@/lib/db";
import { MediaPlayer, type MediaCommand } from "@/modules/presenter/MediaPlayer";
import type { DisplayState, MediaStatus, Scene } from "@/modules/presenter/protocol";
import { Stage } from "@/modules/presenter/Stage";
import { isEnvelope, relayEnvelope } from "@/modules/streaming/obsRelay";
import { customEventPayload } from "@/modules/streaming/useObs";

const STORE = "obs-screen:last";

/**
 * The presentation as OBS renders it (Browser Source "Church Presentation").
 * Public route (no login inside OBS): it shows only what the console sends
 * over the local obs-websocket connection given in the #fragment.
 * Transparent wherever the camera should show — OBS's camera sits underneath.
 * Videos are mirrored muted; the projector's player carries the sound.
 */
export default function ObsScreenPage() {
  const [state, setState] = useState<DisplayState | null>(null);
  const [brand, setBrand] = useState<ChurchSettings | null>(null);
  const [command, setCommand] = useState<MediaCommand | null>(null);
  const [problem, setProblem] = useState<string | null>(null);
  /** Shown only until the console sends the first screen, so setup problems are visible in OBS. */
  const [phase, setPhase] = useState<"loading" | "connecting" | "waiting">("loading");
  const own = useRef<MediaStatus | null>(null);
  const seq = useRef(0);
  const stateRef = useRef<DisplayState | null>(null);

  const issue = useCallback((action: MediaCommand["action"], nonce: string, time?: number) => {
    setCommand({ action, nonce, time, seq: ++seq.current });
  }, []);

  // Last frame + profile survive an OBS restart.
  useEffect(() => {
    try {
      const raw = localStorage.getItem(STORE);
      if (raw) {
        const saved = JSON.parse(raw) as { state?: DisplayState; brand?: ChurchSettings };
        // eslint-disable-next-line react-hooks/set-state-in-effect -- localStorage is client-only
        if (saved.state) { setState(saved.state); stateRef.current = saved.state; }
        if (saved.brand) setBrand(withDefaults(saved.brand));
      }
    } catch { /* storage unavailable */ }
  }, []);

  useEffect(() => {
    const save = (patch: object) => {
      try { localStorage.setItem(STORE, JSON.stringify({ ...JSON.parse(localStorage.getItem(STORE) || "{}"), ...patch })); } catch { /* ignore */ }
    };
    const hash = new URLSearchParams(window.location.hash.slice(1));
    const url = hash.get("ws") || "ws://127.0.0.1:4455";
    const password = hash.get("pw") || undefined;
    let alive = true;
    let obs: OBSWebSocketType | null = null;
    let retry: ReturnType<typeof setTimeout> | undefined;
    let beat: ReturnType<typeof setInterval> | undefined;

    const connect = async () => {
      const { default: OBSWebSocket, EventSubscription } = await import("obs-websocket-js/json");
      if (!alive) return;
      setPhase((p) => (p === "loading" ? "connecting" : p));
      const o = new OBSWebSocket();
      obs = o;
      o.on("CustomEvent", (e) => {
        const d = customEventPayload(e);
        if (!isEnvelope(d, "console")) return;
        const msg = d.msg;
        if (msg.type === "state") {
          stateRef.current = msg.state;
          setState(msg.state);
          save({ state: msg.state });
        } else if (msg.type === "brand") {
          setBrand(withDefaults(msg.settings));
          save({ brand: msg.settings });
        } else if (msg.type === "media") {
          issue(msg.action, msg.nonce);
        } else if (msg.type === "media-sync") {
          // Follow the projector: same play/pause state, and within ~1 s.
          const sc = stateRef.current?.scene;
          const me = own.current;
          if (sc?.kind !== "media" || sc.nonce !== msg.status.nonce || !me || me.nonce !== sc.nonce) return;
          if (msg.status.paused !== me.paused) issue(msg.status.paused ? "pause" : "play", sc.nonce);
          if (Math.abs(msg.status.currentTime - me.currentTime) > 1.2) issue("seek", sc.nonce, msg.status.currentTime + 0.3);
        }
      });
      o.on("ConnectionClosed", () => {
        if (!alive || obs !== o) return;
        retry = setTimeout(() => { void connect(); }, 3000);
      });
      try {
        await o.connect(url, password, { eventSubscriptions: EventSubscription.General });
        setProblem(null);
        setPhase("waiting");
        await o.call("BroadcastCustomEvent", { eventData: relayEnvelope({ type: "hello" }, "screen") as never });
        // Heartbeat, so the console can show that the presentation in OBS is alive.
        clearInterval(beat);
        beat = setInterval(() => {
          void o.call("BroadcastCustomEvent", { eventData: relayEnvelope({ type: "ping", screenId: "obs", fullscreen: true }, "screen") as never }).catch(() => {});
        }, 3000);
      } catch (e) {
        const msg = (e as Error)?.message || "";
        setProblem(/auth/i.test(msg)
          ? "Wrong OBS password. In the church app: Settings → Live streaming → Save & test, then Add presentation to OBS."
          : `Can't connect to OBS at ${url} (${msg || "connection refused"}). Retrying… Check OBS → Tools → WebSocket Server Settings → Enable.`);
        // ConnectionClosed schedules the retry.
      }
    };
    void connect();
    return () => { alive = false; clearTimeout(retry); clearInterval(beat); void obs?.disconnect().catch(() => {}); };
  }, [issue]);

  const onStatus = useCallback((s: MediaStatus) => { own.current = s; }, []);

  return (
    <ChurchOverride value={brand}>
      <style>{"html,body{background:transparent!important;margin:0;overflow:hidden}"}</style>
      <div className="theme-fixed fixed inset-0" data-testid="obs-screen" data-ready={state ? "1" : undefined}>
        {state && (
          <Stage
            state={state}
            cameraStream={null}
            cameraLayer="transparent"
            renderMedia={(scene) => scene.source === "youtube"
              ? <MediaPlayer key={scene.nonce} scene={scene} command={command} onStatus={onStatus} muted />
              : <LocalMediaCard scene={scene} />}
          />
        )}
        {problem && <div className="absolute left-2 top-2 max-w-[90%] rounded bg-red-700 px-2 py-1 text-sm text-white" data-testid="obs-screen-problem">{problem}</div>}
        {!state && !problem && (
          <div className="absolute left-2 top-2 rounded bg-black/70 px-2 py-1 text-sm text-white" data-testid="obs-screen-phase">
            {phase === "loading" ? "Church presentation: starting… (if this stays, update OBS to version 31 or newer)"
              : phase === "connecting" ? "Church presentation: connecting to OBS…"
              : "Church presentation: connected — open the sermon console in Chrome"}
          </div>
        )}
      </div>
    </ChurchOverride>
  );
}

/** Library files live in the console's browser; OBS can't open them, so the stream shows a title card. */
function LocalMediaCard({ scene }: { scene: Extract<Scene, { kind: "media" }> }) {
  return (
    <div className="absolute inset-0 flex flex-col items-center justify-center gap-[3cqh] bg-black text-center" data-testid="obs-local-media">
      <ChurchLogo className="h-[18cqh] w-[18cqh]" shine />
      <div className="px-[8cqw] text-[5cqh] font-semibold text-gold-gloss">{scene.title}</div>
    </div>
  );
}
