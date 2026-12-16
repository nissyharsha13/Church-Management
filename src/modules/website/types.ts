import type { ThemeSettings } from "@/lib/themes/themes";
import type { VerseRef } from "@/lib/bible/reference";
import type { PageContent, SitePageKey } from "./content";

/** What `public_site()` returns: only what the public may see (D-028). */
export interface SitePayment {
  messageEn?: string;
  messageTe?: string;
  upiId?: string;
  payeeName?: string;
  showQr: boolean;
  showUpiId: boolean;
  mobile?: string;
  bankName?: string;
  accountName?: string;
  accountNumber?: string;
  ifsc?: string;
}

export interface SiteChurch {
  slug: string;
  name: string;
  nameTe: string;
  tagline: string;
  pastorName: string;
  address: string;
  serviceTimes: string;
  youtubeName: string;
  youtubeUrl: string;
  /** Uploaded logo (data URL) or "" for the bundled emblem */
  logo: string;
  logoGold: boolean;
  /** The church's time zone, e.g. Asia/Kolkata */
  timezone?: string;
  /** Themes, festivals and church calendar (D-034) */
  theme?: Partial<ThemeSettings>;
  /** The channel connected in Settings → Live streaming (D-030), when there is one */
  youtube?: { id: string; title: string; url: string } | null;
  payment?: SitePayment;
}

export interface SiteSermon {
  id: string;
  title: string;
  date: string;
  speaker: string;
  serviceName: string;
  gist: string;
  verses: VerseRef[];
  /** Only for public or unlisted broadcasts */
  youtube: { url: string; broadcastId: string; scheduledStart: string } | null;
}

export interface SiteNotice {
  id: string; title: string; titleTe: string; details: string; when: string; until: string;
  /** Banner and button (D-031) */
  image: string; link: string; linkLabel: string;
}

export interface SiteData {
  /** Today in the church's time zone ("YYYY-MM-DD"): picks the festival theme (D-034) */
  today?: string;
  church: SiteChurch;
  pages: Partial<Record<SitePageKey, PageContent>>;
  sermons: SiteSermon[];
  /** Sermons streamed publicly on YouTube: their details label the channel's videos and the live stream (D-030) */
  streamed?: SiteSermon[];
  notices: SiteNotice[];
  /** True when showing unpublished drafts (preview in the app) */
  preview?: boolean;
}
