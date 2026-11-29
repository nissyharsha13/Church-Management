import type { SlideVerse } from "@/lib/bible/slides";
import type { MediaKind, MediaSource } from "@/modules/media/types";
import type { ChurchSettings, PaymentConfig } from "@/lib/db";

/**
 * Presenter protocol — the single command language between controllers
 * (pastor console today; media-person console and AI listener later) and
 * the display screen(s). See docs/ARCHITECTURE.md#presenter.
 */

export type LanguageMode = "both" | "primary" | "secondary";

export type Scene =
  | { kind: "blank" }
  | { kind: "logo" }
  /** Before the sermon: greeting, clock, welcome verse, "starting shortly" */
  | { kind: "welcome" }
  /** After the sermon: thank-you, clock, a verse for the week */
  | { kind: "ended" }
  /** Invite the congregation to join in prayer while someone prays */
  | { kind: "prayer"; topicTe: string; topicEn: string; leader: string }
  | { kind: "title"; title: string; subtitle: string }
  /** Tithes & offerings: message, UPI QR, mobile, UPI ID, bank details (as chosen in Settings → Payment) */
  | { kind: "offering"; payment: PaymentConfig }
  /** Selected notices from the Notices module, shown together (cycles when there are many) */
  | { kind: "notices"; items: NoticeItem[] }
  | { kind: "camera" }
  | {
      kind: "verse";
      cueId: string;
      refPrimary: string;
      refSecondary: string;
      primaryAbbr: string;
      secondaryAbbr: string;
      slideIndex: number;
      slideCount: number;
      verses: SlideVerse[];
    }
  | {
      kind: "media";
      cueId: string;
      /** changes on every (re)start so the display reloads the player */
      nonce: string;
      mediaId: string;
      title: string;
      mediaKind: MediaKind;
      source: MediaSource;
      fileId?: string;
      youtubeId?: string;
      startSec?: number;
      endSec?: number;
    };

export interface NoticeItem {
  id: string;
  title: string;
  titleTe: string;
  details: string;
  /** Pre-formatted date/time label, e.g. "Sun, 7 Dec · 6:00 PM" */
  whenLabel: string;
}

export interface DisplayState {
  scene: Scene;
  languageMode: LanguageMode;
  /** When the camera is on, it is the background whenever nothing else is shown. */
  cameraOn: boolean;
  cameraDeviceId: string | null;
  /** Show verses as a lower-third over the camera instead of full screen */
  overlayOnCamera: boolean;
  fontScale: number;
  church: ChurchInfo;
  /**
   * Hall screen (projector) shows the camera too. When off, the hall shows
   * verses/prayer/media full-screen, and the sermon title whenever only the
   * camera is on (the camera then goes to OBS/YouTube only).
   */
  hallCamera?: boolean;
  /** Sermon title + subtitle, for the hall screen while only the camera is on */
  sermon?: { title: string; subtitle: string };
  /** Bible translations used for welcome/ended verses */
  translations: { primary: string; secondary: string };
}

/** Church details shown on the screen (logo itself is read from settings by the screen). */
export interface ChurchInfo {
  name: string;
  nameTe: string;
  tagline: string;
  pastorName: string;
  address: string;
  serviceTimes: string;
  youtubeName: string;
  youtubeUrl: string;
}

export const EMPTY_CHURCH: ChurchInfo = { name: "", nameTe: "", tagline: "", pastorName: "", address: "", serviceTimes: "", youtubeName: "", youtubeUrl: "" };

export interface MediaStatus {
  nonce: string;
  currentTime: number;
  duration: number;
  paused: boolean;
  ended: boolean;
}

export type ControllerMessage =
  | { type: "state"; state: DisplayState; sentAt: number }
  | { type: "media"; action: "play" | "pause" | "restart"; nonce: string }
  /**
   * Relay screens only (OBS): they can't read this computer's saved settings,
   * so the console sends the church profile (logo, name) itself.
   */
  | { type: "brand"; settings: ChurchSettings }
  /** Relay screens only: where the projector's video is, so a mirrored player can stay in sync. */
  | { type: "media-sync"; status: MediaStatus };

export type DisplayMessage =
  | { type: "hello" }
  | { type: "ping"; screenId: string; fullscreen: boolean }
  | { type: "media-status"; status: MediaStatus };

export type PresenterMessage = ControllerMessage | DisplayMessage;

export const INITIAL_STATE: DisplayState = {
  scene: { kind: "logo" },
  languageMode: "both",
  cameraOn: false,
  cameraDeviceId: null,
  overlayOnCamera: true,
  fontScale: 1,
  church: EMPTY_CHURCH,
  translations: { primary: "te-irv", secondary: "en-kjv" },
};

/** What to show when the operator presses "Clear". */
export function backgroundScene(state: DisplayState): Scene {
  return state.cameraOn ? { kind: "camera" } : { kind: "logo" };
}
