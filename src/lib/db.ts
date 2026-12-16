import Dexie, { type EntityTable } from "dexie";
import type { Sermon } from "@/modules/sermons/types";
import type { MediaFile, MediaItem } from "@/modules/media/types";
import { DEFAULT_THEME_SETTINGS, withThemeDefaults, type ThemeSettings } from "@/lib/themes/themes";

/**
 * Local-first storage (IndexedDB). Every record carries `churchId` so the same
 * schema can later sync to a multi-church cloud database (see docs/ARCHITECTURE.md).
 */
export interface ChurchSettings {
  id: string;
  name: string;
  /** Church name in Telugu script */
  nameTe: string;
  tagline: string;
  pastorName: string;
  address: string;
  serviceTimes: string;
  youtubeName: string;
  youtubeUrl: string;
  /** Uploaded logo (data URL, resized). Empty = bundled emblem. */
  logoDataUrl: string;
  /** Render the logo as a glossy gold silhouette (needs a transparent logo). */
  logoGold: boolean;
  /** Default privacy for new YouTube broadcasts */
  streamPrivacy: "public" | "unlisted" | "private";
  /** Go live automatically when YouTube starts receiving video (otherwise press Go live) */
  streamAutoStart: boolean;
  uiLanguage: "en" | "te";
  defaultPrimaryTranslation: string;
  defaultSecondaryTranslation: string;
  defaultSpeaker: string;
  /** Optional sermon length target in minutes, shown as the timer's denominator (0 = off). */
  sermonTargetMin: number;
  /** What the Offering screen shows (Settings → Payment). */
  payment: PaymentConfig;
  /** Website and app themes, festivals and the church calendar (Settings → Themes, D-034) */
  theme: ThemeSettings;
}

export interface PaymentConfig {
  messageTe: string;
  messageEn: string;
  /** UPI ID (VPA), e.g. divinechurch@sbi — the QR code is generated from it. */
  upiId: string;
  /** Name shown in UPI apps when paying */
  payeeName: string;
  mobile: string;
  bankName: string;
  accountName: string;
  accountNumber: string;
  ifsc: string;
  showQr: boolean;
  showUpiId: boolean;
  showMobile: boolean;
  showBank: boolean;
}

/** A church notice / announcement. Active until its end (or the end of its day); then it's history. */
export interface Notice {
  id: string;
  churchId: string;
  title: string;
  /** Optional Telugu title */
  titleTe: string;
  details: string;
  /** Event date/time (local, "YYYY-MM-DDTHH:mm"); may be empty for undated notices */
  when: string;
  /** Show until this date (local "YYYY-MM-DD"); empty = until the end of the event day */
  until: string;
  /** Shown on the church website's Notices page (D-028) */
  onWebsite?: boolean;
  /** Banner photo (public address), shown on the website (D-031) */
  image?: string;
  /** A button on the website, e.g. the Google Meet link or directions to the venue (D-031) */
  link?: string;
  linkLabel?: string;
  createdAt: number;
  updatedAt: number;
}

export interface OutboxEntry {
  /** "<table>:<id>" */
  key: string;
  table: SyncedTable;
  id: string;
  op: "put" | "delete";
  at: number;
}
export type SyncedTable = "sermons" | "media" | "notices" | "sessions" | "churches";

/** Local date "YYYY-MM-DD" of a timestamp. */
export function localDay(ms: number): string {
  const d = new Date(ms);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}

/** Active = its last day ("until", else the event's day) is today or later. Undated + no "until" = always active. */
export function noticeActive(n: Pick<Notice, "when" | "until">, now: number): boolean {
  const last = n.until || n.when.slice(0, 10);
  return !last || last >= localDay(now);
}

export interface SessionEvent {
  t: number;
  kind: string;
  label: string;
}

/** A delivered session: what was shown and when (future: YouTube chapters, AI training data). */
export interface SermonSession {
  id: string;
  churchId: string;
  sermonId: string;
  startedAt: number;
  endedAt?: number;
  events: SessionEvent[];
}

export const DEFAULT_CHURCH_ID = "default";

/**
 * First-run church profile. Seeded from Divine Church's YouTube banner; every
 * field is editable in Settings. Another church only needs to change these.
 */
export const DEFAULT_SETTINGS: ChurchSettings = {
  id: DEFAULT_CHURCH_ID,
  name: "Divine Church",
  nameTe: "డివైన్ చర్చ్",
  tagline: "We Preach CHRIST Crucified — 1 Corinthians 1:23",
  pastorName: "Ps Prasanna Kumar",
  address: "5th Floor, Skyvue Banquet Hall, DNS Business Hub, Opp. Alanati, Manikonda, Hyderabad",
  serviceTimes: "Sunday · 10:30 AM",
  youtubeName: "Prasanna Kumar Official",
  youtubeUrl: "",
  logoDataUrl: "",
  logoGold: true,
  streamPrivacy: "public",
  streamAutoStart: false,
  uiLanguage: "en",
  defaultPrimaryTranslation: "te-irv",
  defaultSecondaryTranslation: "en-kjv",
  defaultSpeaker: "Ps Prasanna Kumar",
  sermonTargetMin: 0,
  payment: {
    messageTe: "దశమభాగాలు & కానుకలు",
    messageEn: "Tithes & Offerings",
    upiId: "",
    payeeName: "Divine Church",
    mobile: "",
    bankName: "",
    accountName: "",
    accountNumber: "",
    ifsc: "",
    showQr: true,
    showUpiId: true,
    showMobile: true,
    showBank: true,
  },
  theme: DEFAULT_THEME_SETTINGS,
};

/** Stored settings merged over defaults (older records lack newer fields). */
export function withDefaults(stored: Partial<ChurchSettings> | undefined): ChurchSettings {
  const s = { ...DEFAULT_SETTINGS, ...(stored ?? {}) };
  s.payment = { ...DEFAULT_SETTINGS.payment, ...(stored?.payment ?? {}) };
  s.theme = withThemeDefaults(stored?.theme);
  // The pre-branding placeholder name is replaced by the real profile.
  if (stored?.name === "Our Church") s.name = DEFAULT_SETTINGS.name;
  return s;
}

class ChurchDB extends Dexie {
  churches!: EntityTable<ChurchSettings, "id">;
  sermons!: EntityTable<Sermon, "id">;
  media!: EntityTable<MediaItem, "id">;
  mediaFiles!: EntityTable<MediaFile, "id">;
  sessions!: EntityTable<SermonSession, "id">;
  notices!: EntityTable<Notice, "id">;
  /** Local changes waiting to be sent to the church database (one entry per record, latest wins). */
  outbox!: EntityTable<OutboxEntry, "key">;

  constructor() {
    super("church-management");
    this.version(1).stores({
      churches: "id",
      sermons: "id, churchId, date, status, updatedAt",
      media: "id, churchId, createdAt",
      mediaFiles: "id",
      sessions: "id, churchId, sermonId, startedAt",
    });
    this.version(2).stores({
      notices: "id, churchId, when, until, updatedAt",
    });
    this.version(3).stores({
      outbox: "key, at",
    });
  }
}

export const db = new ChurchDB();

export async function getSettings(): Promise<ChurchSettings> {
  return withDefaults(await db.churches.get(DEFAULT_CHURCH_ID));
}
