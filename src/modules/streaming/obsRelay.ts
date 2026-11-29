"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import type { ChurchSettings } from "@/lib/db";
import type { MediaStatus, PresenterMessage } from "@/modules/presenter/protocol";
import { registerRelay } from "@/modules/presenter/transport";
import { loadObsConnection, type Obs, type ObsConnection } from "./useObs";

/**
 * The presentation inside OBS ("Browser Source").
 *
 * OBS renders /obs-screen itself, so the stream gets a clean 1920×1080 picture
 * that never goes grey (Chrome stops painting windows that are hidden) and has
 * no browser bars. The console already talks to OBS over obs-websocket; it
 * relays the presenter protocol to that page with BroadcastCustomEvent.
 */
export const RELAY_APP = "divine-presenter-v1";
export const OBS_SCENE = "Presentation";
export const OBS_INPUT = "Church Presentation";
export const OBS_SCREEN_PATH = "/obs-screen";

export interface RelayEnvelope {
  app: typeof RELAY_APP;
  from: "console" | "screen";
  msg: PresenterMessage;
}

export function isEnvelope(d: unknown, from: RelayEnvelope["from"]): d is RelayEnvelope {
  const e = d as RelayEnvelope | null;
  return !!e && e.app === RELAY_APP && e.from === from && typeof e.msg?.type === "string";
}

/**
 * Address OBS loads. The OBS connection rides in the #fragment, which browsers
 * never send to the server; it stays in OBS's own scene file on this computer.
 */
export function presentationUrl(origin: string, conn: ObsConnection) {
  const h = new URLSearchParams({ ws: conn.url });
  if (conn.password) h.set("pw", conn.password);
  return `${origin}${OBS_SCREEN_PATH}#${h}`;
}

function envelope(msg: PresenterMessage, from: RelayEnvelope["from"] = "console") {
  return { app: RELAY_APP, from, msg } satisfies RelayEnvelope as unknown as Record<string, unknown>;
}
export { envelope as relayEnvelope };

/** Is the presentation set up in OBS, and is it answering? */
export type PresentationHealth = "unknown" | "missing" | "ok";

/** Console side: while OBS is connected, mirror everything shown to the presentation inside OBS. */
export function useObsRelay(obs: Obs, settings: ChurchSettings, mediaStatus: MediaStatus | null) {
  const { status, sendCustom, onCustom, raw } = obs;
  const settingsRef = useRef(settings);
  useEffect(() => { settingsRef.current = settings; }, [settings]);
  const [health, setHealth] = useState<PresentationHealth>("unknown");
  const [lastSeen, setLastSeen] = useState(0);
  const [now, setNow] = useState(0);

  useEffect(() => {
    if (status !== "connected") return;
    const send = (msg: PresenterMessage) => sendCustom(envelope(msg));
    const sendBrand = () => send({ type: "brand", settings: settingsRef.current });
    sendBrand();
    const relay = registerRelay(send);
    const off = onCustom((d) => {
      if (!isEnvelope(d, "screen")) return;
      setLastSeen(Date.now());
      // Only "hello" goes to the controller: the OBS page's heartbeat must not
      // count as the projector window being connected.
      if (d.msg.type === "hello") { sendBrand(); relay.receive(d.msg); }
    });
    const tick = setInterval(() => setNow(Date.now()), 2000);
    return () => { off(); relay.dispose(); clearInterval(tick); };
  }, [status, sendCustom, onCustom]);

  /**
   * Check the Browser Source: does it exist, and does it point at this site with
   * this computer's OBS address? Fix the address if not, and reload it (so OBS
   * always runs the latest version of the page).
   */
  const check = useCallback(async () => {
    try {
      const want = presentationUrl(window.location.origin, loadObsConnection());
      const found = await raw((o) => o.call("GetInputSettings", { inputName: OBS_INPUT })).catch(() => null);
      if (!found) { setHealth("missing"); return; }
      if ((found.inputSettings as { url?: string }).url !== want) {
        await raw((o) => o.call("SetInputSettings", { inputName: OBS_INPUT, inputSettings: { url: want }, overlay: true }));
      }
      await raw((o) => o.call("PressInputPropertiesButton", { inputName: OBS_INPUT, propertyName: "refreshnocache" })).catch(() => {});
      setHealth("ok");
    } catch {
      setHealth("unknown");
    }
  }, [raw]);

  useEffect(() => {
    if (status !== "connected") return;
    const id = setTimeout(() => { void check(); }, 0);
    return () => clearTimeout(id);
  }, [status, check]);

  const install = useCallback(async () => {
    await installPresentation(obs, loadObsConnection(), window.location.origin);
    await check();
  }, [obs, check]);

  // Church profile changed (e.g. new logo) -> resend.
  useEffect(() => {
    if (status === "connected") sendCustom(envelope({ type: "brand", settings }));
  }, [settings, status, sendCustom]);

  // Keep the mirrored video in step with the projector's (at most once a second).
  const lastSync = useRef(0);
  useEffect(() => {
    if (status !== "connected" || !mediaStatus) return;
    const t = performance.now();
    if (t - lastSync.current < 1000 && !mediaStatus.paused && !mediaStatus.ended) return;
    lastSync.current = t;
    sendCustom(envelope({ type: "media-sync", status: mediaStatus }));
  }, [mediaStatus, status, sendCustom]);

  return {
    health: status === "connected" ? health : ("unknown" as const),
    /** The page inside OBS answered in the last few seconds. */
    receiving: status === "connected" && lastSeen > 0 && now - lastSeen < 8000,
    install,
    reload: check,
  };
}


const CAMERA_KINDS = ["macos-avcapture", "av_capture_input_v2", "av_capture_input", "dshow_input", "v4l2_input"];

export interface InstallResult {
  createdScene: boolean;
  camera: string | null;
  updated: boolean;
}

/**
 * One click: add (or update) the "Church Presentation" Browser Source in OBS.
 * A new "Presentation" scene gets the first camera underneath, so verses can
 * sit over the camera; the source is transparent wherever the camera should show.
 */
export async function installPresentation(obs: Obs, conn: ObsConnection, origin: string): Promise<InstallResult> {
  return obs.raw(async (o) => {
    const url = presentationUrl(origin, conn);
    const video = await o.call("GetVideoSettings");
    const W = video.baseWidth, H = video.baseHeight;
    const fill = { positionX: 0, positionY: 0, alignment: 5, boundsType: "OBS_BOUNDS_SCALE_INNER", boundsAlignment: 0, boundsWidth: W, boundsHeight: H };

    const { scenes } = await o.call("GetSceneList");
    const createdScene = !scenes.some((s) => s.sceneName === OBS_SCENE);
    if (createdScene) await o.call("CreateScene", { sceneName: OBS_SCENE });

    const { inputs } = await o.call("GetInputList");
    let camera: string | null = null;
    if (createdScene) {
      const cam = inputs.find((i) => CAMERA_KINDS.includes(String(i.unversionedInputKind ?? i.inputKind)));
      if (cam) {
        camera = String(cam.inputName);
        const { sceneItemId } = await o.call("CreateSceneItem", { sceneName: OBS_SCENE, sourceName: camera });
        await o.call("SetSceneItemTransform", { sceneName: OBS_SCENE, sceneItemId, sceneItemTransform: fill });
      }
    }

    const settings = { url, width: W, height: H, fps: 30, reroute_audio: true, shutdown: false, restart_when_active: false, css: "" };
    const updated = inputs.some((i) => i.inputName === OBS_INPUT);
    if (updated) {
      await o.call("SetInputSettings", { inputName: OBS_INPUT, inputSettings: settings, overlay: true });
      const { sceneItems } = await o.call("GetSceneItemList", { sceneName: OBS_SCENE });
      if (!sceneItems.some((i) => i.sourceName === OBS_INPUT)) await o.call("CreateSceneItem", { sceneName: OBS_SCENE, sourceName: OBS_INPUT });
    } else {
      await o.call("CreateInput", { sceneName: OBS_SCENE, inputName: OBS_INPUT, inputKind: "browser_source", inputSettings: settings });
    }
    // Presentation on top of the camera, filling the canvas.
    const { sceneItemId } = await o.call("GetSceneItemId", { sceneName: OBS_SCENE, sourceName: OBS_INPUT });
    const { sceneItems } = await o.call("GetSceneItemList", { sceneName: OBS_SCENE });
    await o.call("SetSceneItemIndex", { sceneName: OBS_SCENE, sceneItemId, sceneItemIndex: sceneItems.length - 1 });
    await o.call("SetSceneItemEnabled", { sceneName: OBS_SCENE, sceneItemId, sceneItemEnabled: true });
    await o.call("SetSceneItemTransform", { sceneName: OBS_SCENE, sceneItemId, sceneItemTransform: { ...fill, boundsType: "OBS_BOUNDS_STRETCH" } });
    return { createdScene, camera, updated };
  });
}

export interface PresentationDiagnosis {
  obsVersion: string;
  platform: string;
  /** Browser Source address, password hidden. */
  url: string;
  urlOk: boolean;
  inScene: boolean;
  visible: boolean;
  onTop: boolean;
  width: number;
  height: number;
  /** What the Browser Source itself draws (PNG data URL, transparent where empty). */
  shot: string | null;
}

/** Ask OBS what the "Church Presentation" source is doing, to find why it isn't answering. */
export async function diagnosePresentation(obs: Obs, origin: string): Promise<PresentationDiagnosis> {
  return obs.raw(async (o) => {
    const v = await o.call("GetVersion");
    const want = presentationUrl(origin, loadObsConnection());
    const inp = await o.call("GetInputSettings", { inputName: OBS_INPUT });
    const st = inp.inputSettings as { url?: string; width?: number; height?: number };
    const { sceneItems } = await o.call("GetSceneItemList", { sceneName: OBS_SCENE }).catch(() => ({ sceneItems: [] as { sourceName?: unknown; sceneItemEnabled?: unknown; sceneItemIndex?: unknown }[] }));
    const item = sceneItems.find((i) => i.sourceName === OBS_INPUT);
    const top = Math.max(-1, ...sceneItems.map((i) => Number(i.sceneItemIndex)));
    const shot = await o.call("GetSourceScreenshot", { sourceName: OBS_INPUT, imageFormat: "png", imageWidth: 640 }).then((r) => r.imageData).catch(() => null);
    return {
      obsVersion: v.obsVersion,
      platform: v.platformDescription,
      url: (st.url ?? "").replace(/([#&]pw=)[^&]*/, "$1•••"),
      urlOk: st.url === want,
      inScene: !!item,
      visible: !!item?.sceneItemEnabled,
      onTop: !!item && Number(item.sceneItemIndex) === top,
      width: Number(st.width ?? 0),
      height: Number(st.height ?? 0),
      shot,
    };
  });
}
