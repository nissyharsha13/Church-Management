/**
 * The church website's editable pages (D-028, D-029): which fields each page has, and the starting text the
 * team edits and publishes. Shared by the public site and the editor.
 *
 * The website is in English. Bible verses are the exception: Telugu first, English underneath (as on the
 * church screens), so verse fields have both languages.
 *
 * `{church}`, `{pastor}`, `{times}` and `{address}` in the text are filled in from Settings, so the
 * starting text is right for the church without retyping its details.
 */

/** A text with its Telugu form (`te` is used only by verse fields; empty elsewhere). */
export interface Bi { en: string; te: string }
/** A page's content: field key → text. */
export type PageContent = Record<string, Bi>;

/** line / text: English; plain: as typed (phone, email); verse / verseRef: Telugu and English. */
export type FieldKind = "line" | "text" | "plain" | "verse" | "verseRef";
export interface FieldDef {
  key: string;
  label: string;
  kind: FieldKind;
  help?: string;
}
export interface PageDef {
  key: SitePageKey;
  title: string;
  /** Website address of the page */
  path: string;
  fields: FieldDef[];
  defaults: PageContent;
}

export type SitePageKey = "home" | "about" | "visit" | "give" | "prayer" | "site";
export const PAGE_KEYS: SitePageKey[] = ["home", "about", "visit", "give", "prayer", "site"];
export const isBilingual = (k: FieldKind) => k === "verse" || k === "verseRef";

const en = (text: string): Bi => ({ en: text, te: "" });
const bi = (english: string, telugu: string): Bi => ({ en: english, te: telugu });

export const PAGES: Record<SitePageKey, PageDef> = {
  home: {
    key: "home", path: "/", title: "Home",
    fields: [
      { key: "heroTitle", label: "Main heading", kind: "line" },
      { key: "heroText", label: "Text under the heading", kind: "text" },
      { key: "welcomeTitle", label: "Welcome heading", kind: "line" },
      { key: "welcomeText", label: "Welcome message", kind: "text", help: "A blank line starts a new paragraph." },
      { key: "verse", label: "Verse of welcome", kind: "verse" },
      { key: "verseRef", label: "Verse reference", kind: "verseRef" },
    ],
    defaults: {
      heroTitle: en("Welcome to {church}"),
      heroText: en("A family of believers in Manikonda, Hyderabad, gathering to worship Jesus, grow in God's Word and serve our city."),
      welcomeTitle: en("You are welcome here"),
      welcomeText: en(
        "Whether you have walked with Jesus for many years or are just beginning to ask questions, there is a place for you at {church}.\n\nOur services are in Telugu and English, with Bible verses shown on screen in both languages, and every sermon is streamed live on YouTube.",
      ),
      verse: bi(
        "Come to Me, all you who are weary and burdened, and I will give you rest.",
        "ప్రయాసపడి భారము మోసికొనుచున్న సమస్త జనులారా, నా యొద్దకు రండి; నేను మీకు విశ్రాంతి కలుగజేతును.",
      ),
      verseRef: bi("Matthew 11:28", "మత్తయి 11:28"),
    },
  },
  about: {
    key: "about", path: "/about", title: "About us",
    fields: [
      { key: "intro", label: "Introduction", kind: "text" },
      { key: "story", label: "Our story", kind: "text", help: "How and when the church began, and what God has done since. A blank line starts a new paragraph. Left empty, this part is hidden." },
      { key: "beliefs", label: "What we believe", kind: "text", help: "One belief per line." },
      { key: "pastorTitle", label: "Pastor heading", kind: "line" },
      { key: "pastorText", label: "About the pastor", kind: "text", help: "A few lines about the pastor: calling, family, ministry. Left empty, this part is hidden." },
    ],
    defaults: {
      intro: en("{church} is a Bible-believing church in Manikonda, Hyderabad, led by {pastor}."),
      story: en(""),
      beliefs: en(
        "The Bible is the inspired Word of God.\nThere is one God: Father, Son and Holy Spirit.\nJesus Christ died for our sins and rose again.\nWe are saved by grace through faith in Jesus.\nThe Holy Spirit lives in every believer and empowers the church.\nJesus will come again.",
      ),
      pastorTitle: en("Our pastor"),
      pastorText: en(""),
    },
  },
  visit: {
    key: "visit", path: "/visit", title: "Visit us",
    fields: [
      { key: "intro", label: "Introduction", kind: "text" },
      { key: "expect", label: "What to expect", kind: "text", help: "A blank line starts a new paragraph." },
      { key: "directions", label: "Directions and parking", kind: "text", help: "Landmarks, which floor or entrance, where to park. Left empty, this part is hidden." },
      { key: "phone", label: "Phone (shown on the site)", kind: "plain" },
      { key: "whatsapp", label: "WhatsApp number (with country code, e.g. 919876543210)", kind: "plain" },
      { key: "email", label: "Email (shown on the site)", kind: "plain" },
    ],
    defaults: {
      intro: en("We meet every {times} at {address}. We would love to meet you."),
      expect: en(
        "The service lasts about two hours: worship songs, prayer and a message from the Bible. You can come as you are.\n\nSomeone from our welcome team will be at the door to help you find a seat.",
      ),
      directions: en(""),
      phone: en(""),
      whatsapp: en(""),
      email: en(""),
    },
  },
  give: {
    key: "give", path: "/give", title: "Give",
    fields: [
      { key: "intro", label: "Introduction", kind: "text" },
      { key: "verse", label: "Verse", kind: "verse" },
      { key: "verseRef", label: "Verse reference", kind: "verseRef" },
    ],
    defaults: {
      intro: en("Thank you for supporting the ministry of {church}. Your tithes and offerings help us worship, teach God's Word and care for people in need."),
      verse: bi(
        "Each one should give what he has decided in his heart to give, not out of regret or compulsion. For God loves a cheerful giver.",
        "సణుగుకొనకయు బలవంతముగా కాకయు ప్రతివాడును తన హృదయములో నిశ్చయించుకొనిన ప్రకారము ఇయ్యవలెను; దేవుడు ఉత్సాహముగా ఇచ్చువానిని ప్రేమించును.",
      ),
      verseRef: bi("2 Corinthians 9:7", "2 కొరింథీయులకు 9:7"),
    },
  },
  prayer: {
    key: "prayer", path: "/prayer", title: "Prayer request",
    fields: [
      { key: "intro", label: "Introduction", kind: "text" },
      { key: "thanks", label: "Message after sending", kind: "text" },
    ],
    defaults: {
      intro: en("How can we pray for you? Your request goes only to our pastors and prayer team, and is kept confidential."),
      thanks: en("Thank you. We have received your request and will be praying for you."),
    },
  },
  site: {
    key: "site", path: "/", title: "Whole website",
    fields: [
      { key: "description", label: "Short description (shown in Google results)", kind: "text" },
      { key: "footerVerse", label: "Footer verse", kind: "verse" },
      { key: "footerVerseRef", label: "Footer verse reference", kind: "verseRef" },
    ],
    defaults: {
      description: en("{church}, Manikonda, Hyderabad. Telugu and English worship every {times}. Sermons, live services, prayer requests and more."),
      footerVerse: bi("Jesus Christ is the same yesterday and today and forever.", "యేసుక్రీస్తు నిన్న, నేడు, ఒక్కటేరీతిగా ఉన్నాడు; అవును యుగయుగములకును ఒక్కటే రీతిగా ఉండును."),
      footerVerseRef: bi("Hebrews 13:8", "హెబ్రీయులకు 13:8"),
    },
  },
};

/** A page's text: the saved content, with the starting text for any field not filled in yet. */
export function withDefaults(key: SitePageKey, saved: Partial<PageContent> | null | undefined): PageContent {
  const out: PageContent = {};
  for (const f of PAGES[key].fields) {
    const d = PAGES[key].defaults[f.key] ?? en("");
    const s = saved?.[f.key];
    out[f.key] = s && typeof s === "object"
      ? { en: String(s.en ?? ""), te: isBilingual(f.kind) ? String(s.te ?? "") : "" }
      : { ...d };
  }
  return out;
}

export interface ChurchFacts { name: string; nameTe: string; pastorName: string; serviceTimes: string; address: string }

/** Fills `{church}`, `{pastor}`, `{times}`, `{address}` with the church's details. */
export function fill(text: string, c: ChurchFacts): string {
  return text
    .replaceAll("{church}", c.name)
    .replaceAll("{pastor}", c.pastorName || "our pastor")
    .replaceAll("{times}", c.serviceTimes || "Sunday")
    .replaceAll("{address}", c.address || "our church building");
}
