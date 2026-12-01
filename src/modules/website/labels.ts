import type { Bi } from "./content";

/**
 * Fixed words on the website, in both languages. The website shows English and Telugu side by side in the
 * page and switches with a CSS class (D-028), so these don't go through the app's useT() dictionary,
 * which follows one person's chosen app language.
 */
const b = (en: string, te: string): Bi => ({ en, te });

export const L = {
  home: b("Home", "హోమ్"),
  about: b("About", "మా గురించి"),
  sermons: b("Sermons", "ప్రసంగాలు"),
  live: b("Live", "ప్రత్యక్ష ప్రసారం"),
  notices: b("Notices", "ప్రకటనలు"),
  visit: b("Visit", "సందర్శించండి"),
  give: b("Give", "కానుకలు"),
  prayer: b("Prayer", "ప్రార్థన"),
  menu: b("Menu", "మెనూ"),
  signIn: b("Sign in", "సైన్ ఇన్"),
  openApp: b("Open the app", "యాప్ తెరవండి"),
  planVisit: b("Plan your visit", "మీ సందర్శన"),
  watchSermons: b("Watch sermons", "ప్రసంగాలు చూడండి"),
  watchLive: b("Watch live", "ప్రత్యక్షంగా చూడండి"),
  serviceTimes: b("Service times", "ఆరాధన సమయాలు"),
  address: b("Address", "చిరునామా"),
  pastor: b("Pastor", "పాస్టర్"),
  latestSermons: b("Latest sermons", "ఇటీవలి ప్రసంగాలు"),
  allSermons: b("All sermons", "అన్ని ప్రసంగాలు"),
  noSermons: b("Sermons will appear here soon.", "ప్రసంగాలు త్వరలో ఇక్కడ కనిపిస్తాయి."),
  upcoming: b("Coming up", "రాబోయేవి"),
  noNotices: b("No notices right now.", "ప్రస్తుతం ప్రకటనలు లేవు."),
  allNotices: b("All notices", "అన్ని ప్రకటనలు"),
  scripture: b("Scripture", "లేఖనాలు"),
  watchOnYouTube: b("Watch on YouTube", "యూట్యూబ్‌లో చూడండి"),
  noRecording: b("The recording will be added here.", "రికార్డింగ్ ఇక్కడ జతచేయబడుతుంది."),
  sermonNotOnSite: b("This sermon isn't on the website.", "ఈ ప్రసంగం వెబ్‌సైట్‌లో లేదు."),
  openInApp: b("Church team: open it in the app", "సంఘ బృందం: యాప్‌లో తెరవండి"),
  backToSermons: b("← All sermons", "← అన్ని ప్రసంగాలు"),
  liveTitle: b("Join us live", "ప్రత్యక్షంగా మాతో చేరండి"),
  liveText: b(
    "Every service is streamed live on our YouTube channel. If we are live right now, the button below opens the stream.",
    "ప్రతి ఆరాధన మా యూట్యూబ్ ఛానెల్‌లో ప్రత్యక్ష ప్రసారం అవుతుంది. ఇప్పుడు ప్రసారం జరుగుతుంటే, కింది బటన్ దానిని తెరుస్తుంది.",
  ),
  openChannelLive: b("Open the live stream on YouTube", "యూట్యూబ్‌లో ప్రత్యక్ష ప్రసారం తెరవండి"),
  latestBroadcast: b("Latest broadcast", "ఇటీవలి ప్రసారం"),
  noChannel: b("Our YouTube channel will be linked here.", "మా యూట్యూబ్ ఛానెల్ ఇక్కడ జతచేయబడుతుంది."),
  whatToExpect: b("What to expect", "ఏమి ఆశించవచ్చు"),
  directions: b("Directions and parking", "దారి మరియు పార్కింగ్"),
  contact: b("Contact", "సంప్రదించండి"),
  call: b("Call", "కాల్ చేయండి"),
  whatsapp: b("WhatsApp", "వాట్సాప్"),
  email: b("Email", "ఈమెయిల్"),
  openMap: b("Open in Google Maps", "గూగుల్ మ్యాప్స్‌లో తెరవండి"),
  beliefs: b("What we believe", "మేము నమ్మేది"),
  ourStory: b("Our story", "మా కథ"),
  scanToPay: b("Scan with any UPI app", "ఏదైనా UPI యాప్‌తో స్కాన్ చేయండి"),
  payOnPhone: b("Pay with a UPI app on this phone", "ఈ ఫోన్‌లోని UPI యాప్‌తో చెల్లించండి"),
  upiId: b("UPI ID", "UPI ID"),
  mobile: b("Mobile", "మొబైల్"),
  bank: b("Bank transfer", "బ్యాంక్ బదిలీ"),
  accountName: b("Account name", "ఖాతా పేరు"),
  accountNumber: b("Account number", "ఖాతా సంఖ్య"),
  ifsc: b("IFSC", "IFSC"),
  bankName: b("Bank", "బ్యాంక్"),
  noPayment: b("Giving details will be added here soon.", "కానుక వివరాలు త్వరలో ఇక్కడ జతచేయబడతాయి."),
  yourName: b("Your name (optional)", "మీ పేరు (ఐచ్ఛికం)"),
  yourContact: b("Phone or email, if you'd like us to contact you (optional)", "మేము మిమ్మల్ని సంప్రదించాలంటే ఫోన్ లేదా ఈమెయిల్ (ఐచ్ఛికం)"),
  yourRequest: b("Your prayer request", "మీ ప్రార్థన విన్నపం"),
  anonymous: b("Keep my name private", "నా పేరు గోప్యంగా ఉంచండి"),
  send: b("Send", "పంపండి"),
  sending: b("Sending…", "పంపుతున్నాం…"),
  sendAnother: b("Send another request", "మరొక విన్నపం పంపండి"),
  sendFailed: b("It couldn't be sent. Please try again in a few minutes.", "పంపడం కుదరలేదు. కొన్ని నిమిషాల తర్వాత మళ్ళీ ప్రయత్నించండి."),
  tooShort: b("Please write a few words.", "దయచేసి కొన్ని మాటలు రాయండి."),
  preview: b("Preview: drafts are shown. Visitors see the published version.", "ప్రివ్యూ: డ్రాఫ్ట్‌లు చూపబడుతున్నాయి. సందర్శకులు ప్రచురించిన రూపాన్ని చూస్తారు."),
  unavailable: b("The website is being updated. Please check back shortly.", "వెబ్‌సైట్ నవీకరించబడుతోంది. కొద్దిసేపటి తర్వాత మళ్ళీ చూడండి."),
  privacy: b("Privacy", "గోప్యత"),
  terms: b("Terms", "నిబంధనలు"),
};

const MONTHS: Bi[] = [
  b("January", "జనవరి"), b("February", "ఫిబ్రవరి"), b("March", "మార్చి"), b("April", "ఏప్రిల్"), b("May", "మే"), b("June", "జూన్"),
  b("July", "జూలై"), b("August", "ఆగస్టు"), b("September", "సెప్టెంబర్"), b("October", "అక్టోబర్"), b("November", "నవంబర్"), b("December", "డిసెంబర్"),
];

/**
 * "2026-11-30" (optionally with "T10:30") → "30 November 2026" / "30 నవంబర్ 2026", with the time when given.
 * Parsed by hand (no Date): pages are prerendered and must not depend on the server's clock or time zone.
 */
export function formatDate(value: string): Bi | null {
  const m = /^(\d{4})-(\d{2})-(\d{2})(?:T(\d{2}):(\d{2}))?/.exec(value || "");
  if (!m) return null;
  const month = MONTHS[Number(m[2]) - 1];
  if (!month) return null;
  const day = Number(m[3]);
  let time = "";
  if (m[4]) {
    const h = Number(m[4]);
    time = ` · ${((h + 11) % 12) + 1}:${m[5]} ${h < 12 ? "AM" : "PM"}`;
  }
  return { en: `${day} ${month.en} ${m[1]}${time}`, te: `${day} ${month.te} ${m[1]}${time}` };
}

/** YouTube video id from a watch / live / youtu.be link, or the broadcast id (a broadcast's id is its video id). */
export function youTubeId(y: { url?: string; broadcastId?: string } | null | undefined): string | null {
  if (!y) return null;
  if (y.broadcastId && /^[\w-]{11}$/.test(y.broadcastId)) return y.broadcastId;
  const m = /(?:v=|youtu\.be\/|\/live\/|\/embed\/)([\w-]{11})/.exec(y.url ?? "");
  return m ? m[1] : null;
}
