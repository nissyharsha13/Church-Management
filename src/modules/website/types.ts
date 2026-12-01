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

export interface SiteNotice { id: string; title: string; titleTe: string; details: string; when: string; until: string }

export interface SiteData {
  church: SiteChurch;
  pages: Partial<Record<SitePageKey, PageContent>>;
  sermons: SiteSermon[];
  notices: SiteNotice[];
  /** True when showing unpublished drafts (preview in the app) */
  preview?: boolean;
}
