"use client";

import { useEffect, useRef } from "react";
import type { SlideVerse } from "@/lib/bible/slides";
import type { DisplayState, Scene } from "./protocol";
import { BrandBoard, LogoScene, ThemeBackground } from "./BrandBoard";
import { PrayerScene } from "./PrayerScene";
import { NoticesScene, OfferingScene } from "./InfoScenes";

/**
 * Renders what the congregation sees. Used by the display window AND the
 * console's live monitor, so they always match. All sizes are in container
 * units (cqh/cqw), so the same layout scales from a thumbnail to a projector.
 */
interface StageProps {
  state: DisplayState;
  cameraStream: MediaStream | null;
  /** Renders the media scene. The display passes a real player; the monitor a lightweight preview. */
  renderMedia: (scene: Extract<Scene, { kind: "media" }>) => React.ReactNode;
  /**
   * "transparent": leave the camera area see-through instead of drawing the camera
   * (inside OBS, where OBS's own camera source sits underneath).
   */
  cameraLayer?: "stream" | "transparent";
  /**
   * "hall": the projector screen in church. Unless "show camera on the hall
   * screen" is on, it never shows the camera: verses go full-screen and a
   * camera-only moment shows the sermon title. "stream" (default): OBS/YouTube
   * and the console previews.
   */
  audience?: "hall" | "stream";
}

/** What a given screen should show for the console's state. */
export function forAudience(state: DisplayState, audience: "hall" | "stream"): DisplayState {
  if (audience !== "hall" || state.hallCamera || !state.cameraOn) return state;
  const scene: Scene = state.scene.kind === "camera"
    ? { kind: "title", title: state.sermon?.title ?? "", subtitle: state.sermon?.subtitle ?? "" }
    : state.scene;
  return { ...state, cameraOn: false, scene };
}

export function Stage({ state: input, cameraStream, renderMedia, cameraLayer = "stream", audience = "stream" }: StageProps) {
  const state = forAudience(input, audience);
  const { scene } = state;
  const showCameraBg = state.cameraOn && (scene.kind === "camera" || ((scene.kind === "verse" || scene.kind === "prayer") && state.overlayOnCamera));
  const seeThrough = showCameraBg && cameraLayer === "transparent";
  return (
    <div className={`theme-fixed relative h-full w-full overflow-hidden text-white select-none ${seeThrough ? "bg-transparent" : "bg-black"}`} style={{ containerType: "size" }} data-camera={seeThrough ? "transparent" : undefined}>
      {/* Background layer */}
      {showCameraBg ? !seeThrough && <CameraView stream={cameraStream} /> : scene.kind !== "blank" && scene.kind !== "media" && <ThemeBackground />}

      {scene.kind === "logo" && <LogoScene church={state.church} />}
      {scene.kind === "welcome" && <BrandBoard state={state} variant="welcome" />}
      {scene.kind === "ended" && <BrandBoard state={state} variant="ended" />}
      {scene.kind === "prayer" && <PrayerScene state={state} scene={scene} overlay={showCameraBg} />}
      {scene.kind === "title" && <TitleScene title={scene.title} subtitle={scene.subtitle} />}
      {scene.kind === "verse" && <VerseScene scene={scene} state={state} overlay={showCameraBg} />}
      {scene.kind === "media" && renderMedia(scene)}
      {scene.kind === "offering" && <OfferingScene payment={scene.payment} state={state} />}
      {scene.kind === "notices" && <NoticesScene items={scene.items} state={state} />}
      {scene.kind === "camera" && !state.cameraOn && <LogoScene church={state.church} />}
    </div>
  );
}

export function CameraView({ stream }: { stream: MediaStream | null }) {
  const ref = useRef<HTMLVideoElement>(null);
  useEffect(() => {
    if (ref.current) ref.current.srcObject = stream;
  }, [stream]);
  if (!stream) return <div className="absolute inset-0 flex items-center justify-center bg-neutral-900 text-[3cqh] text-neutral-500">📷</div>;
  return <video ref={ref} autoPlay muted playsInline className="absolute inset-0 h-full w-full object-cover" />;
}

function TitleScene({ title, subtitle }: { title: string; subtitle: string }) {
  return (
    <div className="absolute inset-0 flex flex-col items-center justify-center gap-[3cqh] px-[8cqw] text-center">
      <div className="h-[0.4cqh] w-[12cqw] bg-[linear-gradient(90deg,transparent,#d4a52c,transparent)]" />
      <div className="text-[8cqh] font-bold leading-tight text-gold-gloss animate-shine" style={{ textWrap: "balance" }}>{title}</div>
      <div className="h-[0.4cqh] w-[12cqw] bg-[linear-gradient(90deg,transparent,#d4a52c,transparent)]" />
      {subtitle && <div className="text-[3.6cqh] text-gold-100/90">{subtitle}</div>}
    </div>
  );
}

/** Font size (cqh) that keeps the text on screen: longer text => smaller font. */
function fit(chars: number, k: number, min: number, max: number) {
  return Math.max(min, Math.min(max, k / Math.sqrt(chars + 20)));
}

function VerseScene({ scene, state, overlay }: { scene: Extract<Scene, { kind: "verse" }>; state: DisplayState; overlay: boolean }) {
  const mode = state.languageMode;
  const showP = mode !== "secondary";
  const showS = mode !== "primary" && scene.verses.some((v) => v.secondary);
  const pText = showP ? scene.verses.map((v) => v.primary ?? "").join(" ") : "";
  const sText = showS ? scene.verses.map((v) => v.secondary ?? "").join(" ") : "";
  const scale = state.fontScale * (overlay ? 0.62 : 1);
  const single = !(showP && showS);
  const pSize = fit(pText.length, single ? 82 : 72, 2.4, single ? 8 : 7) * scale;
  const sSize = fit(sText.length, single ? 82 : 60, 2.2, single ? 8 : 5.5) * scale;
  const ref = [showP && scene.refPrimary, showS && `${scene.refSecondary} (${scene.secondaryAbbr})`].filter(Boolean).join("  ·  ");
  const multi = scene.verses.length > 1;

  const body = (
    <>
      {showP && <VerseBlock verses={scene.verses} pick="primary" size={pSize} multi={multi} lang="te" />}
      {showP && showS && <div className="my-[1.6cqh] h-px w-full bg-white/25" />}
      {showS && <VerseBlock verses={scene.verses} pick="secondary" size={sSize} multi={multi} lang="en" dim={showP} />}
      <div className="mt-[2cqh] flex items-center justify-between text-[2.8cqh] font-semibold text-gold-300" style={{ fontSize: `${2.8 * Math.max(0.75, scale)}cqh` }}>
        <span>{ref}</span>
        {scene.slideCount > 1 && <span className="text-white/50">{scene.slideIndex + 1}/{scene.slideCount}</span>}
      </div>
    </>
  );

  if (overlay) {
    return (
      <div className="absolute inset-x-[3cqw] bottom-[4cqh] max-h-[52cqh] overflow-hidden rounded-[1.5cqh] bg-black/70 px-[3cqw] py-[2.5cqh] backdrop-blur-sm">
        {body}
      </div>
    );
  }
  return <div className="absolute inset-0 flex flex-col justify-center px-[6cqw] py-[5cqh]">{body}</div>;
}

function VerseBlock({ verses, pick, size, multi, lang, dim }: { verses: SlideVerse[]; pick: "primary" | "secondary"; size: number; multi: boolean; lang: string; dim?: boolean }) {
  return (
    <p lang={lang} className={`${lang === "te" ? "leading-[1.65]" : "leading-[1.45]"} ${dim ? "text-white/85" : ""} ${lang === "te" ? "font-[family-name:var(--font-telugu)]" : ""}`} style={{ fontSize: `${size}cqh`, textWrap: "pretty" }}>
      {verses.map((v) => v[pick] && (
        <span key={v.n}>
          {multi && <sup className="mr-[0.4em] text-[0.55em] font-bold text-gold-300/90">{v.label ?? v.n}</sup>}
          {v[pick]}{" "}
        </span>
      ))}
    </p>
  );
}

