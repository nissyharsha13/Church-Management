/**
 * Fixed words on the website. The website is in English (D-029); only Bible verses are shown in Telugu with
 * English underneath. These stay out of the app's useT() dictionary, which follows a team member's app language.
 */
export const L = {
  home: "Home",
  about: "About",
  sermons: "Sermons",
  live: "Live",
  notices: "Notices",
  visit: "Visit",
  give: "Give",
  prayer: "Prayer",
  menu: "Menu",
  signIn: "Sign in",
  openApp: "Open the app",
  planVisit: "Plan your visit",
  watchSermons: "Watch sermons",
  watchLive: "Watch live",
  serviceTimes: "Service times",
  address: "Address",
  pastor: "Pastor",
  latestSermons: "Latest sermons",
  allSermons: "All sermons",
  noSermons: "Sermons will appear here soon.",
  upcoming: "Coming up",
  noNotices: "No notices right now.",
  allNotices: "All notices",
  scripture: "Scripture",
  watchOnYouTube: "Watch on YouTube",
  noRecording: "The recording will be added here.",
  backToSermons: "All sermons",
  sermonNotOnSite: "This sermon isn't on the website.",
  openInApp: "Church team: open it in the app",
  liveTitle: "Join us live",
  liveText: "Every service is streamed live on our YouTube channel. If we are live right now, the button below opens the stream.",
  openChannelLive: "Open the live stream",
  latestBroadcast: "Latest broadcast",
  noChannel: "Our YouTube channel will be linked here.",
  whatToExpect: "What to expect",
  directions: "Directions and parking",
  contact: "Contact us",
  call: "Call",
  whatsapp: "WhatsApp",
  email: "Email",
  openMap: "Open in Google Maps",
  getDirections: "Get directions",
  joinOnline: "Join online",
  when: "When",
  where: "Where",
  beliefs: "What we believe",
  ourStory: "Our story",
  scanToPay: "Scan with any UPI app",
  payOnPhone: "Pay with a UPI app",
  upiId: "UPI ID",
  mobile: "Mobile",
  bank: "Bank transfer",
  accountName: "Account name",
  accountNumber: "Account number",
  ifsc: "IFSC",
  bankName: "Bank",
  waysToGive: "Ways to give",
  noPayment: "Giving details will be added here soon.",
  yourName: "Your name (optional)",
  yourContact: "Phone or email, if you'd like us to contact you (optional)",
  yourRequest: "Your prayer request",
  anonymous: "Keep my name private",
  send: "Send request",
  sending: "Sending…",
  sendAnother: "Send another request",
  sendFailed: "It couldn't be sent. Please try again in a few minutes.",
  tooShort: "Please write a few words.",
  preview: "Preview: drafts are shown. Visitors see the published version.",
  unavailable: "The website is being updated. Please check back shortly.",
  privacy: "Privacy",
  terms: "Terms",
  joinUs: "Join us",
  liveNow: "Live now",
  nextLive: "Next live stream",
  latestSermon: "Latest sermon",
  featured: "Featured",
  shorts: "Shorts",
  shortsTitle: "Short clips from our sermons",
  fromChannel: "From our YouTube channel",
  allShorts: "More Shorts on YouTube",
  notLive: "We're not live right now",
  notLiveText: "Our services are streamed live every week. Watch the latest sermon below, or open the channel to see if we're live.",
  watchLatest: "Watch the latest sermon",
  startsAt: "Starts at",
  startedAt: "Started at",
  openOnYouTube: "Open on YouTube",
  allOnYouTube: "See all on YouTube",
  pastSermons: "Past sermons",
  sermonsFromYouTube: "Every service, recorded live. Choose a sermon to watch it on YouTube.",
  speaker: "Speaker",
  visitUs: "Visit us",
};

const MONTHS = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];

/**
 * "2026-11-30" (optionally with "T10:30") → "30 November 2026" (· 10:30 AM).
 * Parsed by hand (no Date): pages are prerendered and must not depend on the server's clock or time zone.
 */
export function formatDate(value: string): string | null {
  const m = /^(\d{4})-(\d{2})-(\d{2})(?:T(\d{2}):(\d{2}))?/.exec(value || "");
  if (!m) return null;
  const month = MONTHS[Number(m[2]) - 1];
  if (!month) return null;
  let time = "";
  if (m[4]) {
    const h = Number(m[4]);
    time = ` · ${((h + 11) % 12) + 1}:${m[5]} ${h < 12 ? "AM" : "PM"}`;
  }
  return `${Number(m[3])} ${month} ${m[1]}${time}`;
}

/** YouTube video id from a watch / live / youtu.be link, or the broadcast id (a broadcast's id is its video id). */
export function youTubeId(y: { url?: string; broadcastId?: string } | null | undefined): string | null {
  if (!y) return null;
  if (y.broadcastId && /^[\w-]{11}$/.test(y.broadcastId)) return y.broadcastId;
  const m = /(?:v=|youtu\.be\/|\/live\/|\/embed\/)([\w-]{11})/.exec(y.url ?? "");
  return m ? m[1] : null;
}

/** "1 – 31 December 2026 · 7:30 PM" for a notice with an end date; "12 December 2026 · 7:00 PM" otherwise. */
export function noticeDates(n: { when: string; until: string }): string {
  const start = formatDate(n.when.slice(0, 10)), end = formatDate(n.until);
  const time = /T(\d{2}:\d{2})/.test(n.when) ? (formatDate(n.when) ?? "").split(" · ")[1] ?? "" : "";
  if (start && end && n.until > n.when.slice(0, 10)) {
    const [d1, m1, y1] = start.split(" "), [, m2, y2] = end.split(" ");
    const range = y1 !== y2 ? `${start} – ${end}` : m1 !== m2 ? `${d1} ${m1} – ${end}` : `${d1} – ${end}`;
    return time ? `${range} · ${time}` : range;
  }
  return formatDate(n.when) ?? (end ? `Until ${end}` : "");
}
