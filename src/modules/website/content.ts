/**
 * The church website's editable pages (D-028): which fields each page has, and the starting text in
 * English and Telugu that the team edits and publishes. Shared by the public site and the editor.
 *
 * `{church}`, `{pastor}`, `{times}` and `{address}` in the text are filled in from Settings, so the
 * starting text is right for the church without retyping its details.
 */

/** One piece of text in both languages. */
export interface Bi { en: string; te: string }
/** A page's content: field key → text. */
export type PageContent = Record<string, Bi>;

export type FieldKind = "line" | "text" | "plain";
export interface FieldDef {
  key: string;
  label: string;
  kind: FieldKind;
  help?: string;
}
export interface PageDef {
  key: SitePageKey;
  title: Bi;
  /** Website address of the page */
  path: string;
  fields: FieldDef[];
  defaults: PageContent;
}

export type SitePageKey = "home" | "about" | "visit" | "give" | "prayer" | "site";
export const PAGE_KEYS: SitePageKey[] = ["home", "about", "visit", "give", "prayer", "site"];

const bi = (en: string, te: string): Bi => ({ en, te });

export const PAGES: Record<SitePageKey, PageDef> = {
  home: {
    key: "home", path: "/", title: bi("Home", "హోమ్"),
    fields: [
      { key: "heroTitle", label: "Main heading", kind: "line" },
      { key: "heroText", label: "Text under the heading", kind: "text" },
      { key: "welcomeTitle", label: "Welcome heading", kind: "line" },
      { key: "welcomeText", label: "Welcome message", kind: "text", help: "A blank line starts a new paragraph." },
      { key: "verse", label: "Verse of welcome", kind: "text" },
      { key: "verseRef", label: "Verse reference", kind: "line" },
    ],
    defaults: {
      heroTitle: bi("Welcome to {church}", "{church}కు స్వాగతం"),
      heroText: bi(
        "A family of believers in Manikonda, Hyderabad, gathering to worship Jesus, grow in God's Word and serve our city. Join us this {times}.",
        "హైదరాబాద్‌లోని మణికొండలో యేసును ఆరాధించడానికి, దేవుని వాక్యంలో ఎదగడానికి, మన పట్టణానికి సేవ చేయడానికి కలిసివచ్చే విశ్వాసుల కుటుంబం. ఈ {times} మాతో కలవండి.",
      ),
      welcomeTitle: bi("You are welcome here", "మీకు ఇక్కడ స్వాగతం"),
      welcomeText: bi(
        "Whether you have walked with Jesus for many years or are just beginning to ask questions, there is a place for you at {church}.\n\nOur services are in Telugu and English, with Bible verses shown on screen in both languages, and every sermon is streamed live on YouTube.",
        "మీరు చాలా సంవత్సరాలుగా యేసుతో నడుస్తున్నా, లేదా ఇప్పుడే ప్రశ్నలు అడగడం మొదలుపెట్టినా, {church}లో మీకు స్థానం ఉంది.\n\nమా ఆరాధనలు తెలుగు మరియు ఇంగ్లీష్‌లో జరుగుతాయి. బైబిల్ వచనాలు రెండు భాషల్లో తెరపై చూపబడతాయి, ప్రతి ప్రసంగం యూట్యూబ్‌లో ప్రత్యక్ష ప్రసారం అవుతుంది.",
      ),
      verse: bi(
        "Come to Me, all you who are weary and burdened, and I will give you rest.",
        "ప్రయాసపడి భారము మోసికొనుచున్న సమస్త జనులారా, నా యొద్దకు రండి; నేను మీకు విశ్రాంతి కలుగజేతును.",
      ),
      verseRef: bi("Matthew 11:28", "మత్తయి 11:28"),
    },
  },
  about: {
    key: "about", path: "/about", title: bi("About us", "మా గురించి"),
    fields: [
      { key: "intro", label: "Introduction", kind: "text" },
      { key: "story", label: "Our story", kind: "text", help: "How and when the church began, and what God has done since. A blank line starts a new paragraph. Left empty, this part is hidden." },
      { key: "beliefs", label: "What we believe", kind: "text", help: "One belief per line." },
      { key: "pastorTitle", label: "Pastor heading", kind: "line" },
      { key: "pastorText", label: "About the pastor", kind: "text", help: "A few lines about the pastor: calling, family, ministry. Left empty, this part is hidden." },
    ],
    defaults: {
      intro: bi(
        "{church} is a Bible-believing church in Manikonda, Hyderabad, led by {pastor}.",
        "{church} హైదరాబాద్‌లోని మణికొండలో {pastor} గారి నాయకత్వంలో ఉన్న బైబిల్‌ను నమ్మే సంఘం.",
      ),
      story: bi("", ""),
      beliefs: bi(
        "The Bible is the inspired Word of God.\nThere is one God: Father, Son and Holy Spirit.\nJesus Christ died for our sins and rose again.\nWe are saved by grace through faith in Jesus.\nThe Holy Spirit lives in every believer and empowers the church.\nJesus will come again.",
        "బైబిల్ దేవుని ప్రేరేపిత వాక్యము.\nదేవుడు ఒక్కడే: తండ్రి, కుమారుడు, పరిశుద్ధాత్మ.\nయేసుక్రీస్తు మన పాపముల కొరకు మరణించి తిరిగి లేచెను.\nయేసునందు విశ్వాసము ద్వారా కృపచేతనే రక్షణ.\nపరిశుద్ధాత్మ ప్రతి విశ్వాసిలో నివసించి సంఘాన్ని బలపరచును.\nయేసు మరల వచ్చును.",
      ),
      pastorTitle: bi("Our pastor", "మా పాస్టర్"),
      pastorText: bi("", ""),
    },
  },
  visit: {
    key: "visit", path: "/visit", title: bi("Visit us", "మమ్మల్ని సందర్శించండి"),
    fields: [
      { key: "intro", label: "Introduction", kind: "text" },
      { key: "expect", label: "What to expect", kind: "text", help: "A blank line starts a new paragraph." },
      { key: "directions", label: "Directions and parking", kind: "text", help: "Landmarks, which floor or entrance, where to park. Left empty, this part is hidden." },
      { key: "phone", label: "Phone (shown on the site)", kind: "plain" },
      { key: "whatsapp", label: "WhatsApp number (with country code, e.g. 919876543210)", kind: "plain" },
      { key: "email", label: "Email (shown on the site)", kind: "plain" },
    ],
    defaults: {
      intro: bi(
        "We meet every {times} at {address}. We would love to meet you.",
        "ప్రతి {times} {address} వద్ద మేము కలుస్తాము. మిమ్మల్ని కలవడానికి ఎదురుచూస్తున్నాము.",
      ),
      expect: bi(
        "The service lasts about two hours: worship songs, prayer and a message from the Bible. You can come as you are.\n\nSomeone from our welcome team will be at the door to help you find a seat.",
        "ఆరాధన సుమారు రెండు గంటలు: ఆరాధన పాటలు, ప్రార్థన, బైబిల్ నుండి సందేశం. మీరు ఉన్నట్లుగానే రావచ్చు.\n\nమా స్వాగత బృందం ద్వారం వద్ద ఉండి మీకు కూర్చునే స్థలం చూపిస్తారు.",
      ),
      directions: bi("", ""),
      phone: bi("", ""),
      whatsapp: bi("", ""),
      email: bi("", ""),
    },
  },
  give: {
    key: "give", path: "/give", title: bi("Give", "కానుకలు"),
    fields: [
      { key: "intro", label: "Introduction", kind: "text" },
      { key: "note", label: "Note below the payment details", kind: "text" },
    ],
    defaults: {
      intro: bi(
        "Thank you for supporting the ministry of {church}. Your tithes and offerings help us worship, teach God's Word and care for people in need.",
        "{church} పరిచర్యకు సహాయం చేస్తున్నందుకు ధన్యవాదాలు. మీ దశమభాగాలు మరియు కానుకలు ఆరాధనకు, దేవుని వాక్య బోధకు, అవసరంలో ఉన్నవారిని ఆదుకోవడానికి ఉపయోగపడతాయి.",
      ),
      note: bi(
        "Each one should give what he has decided in his heart to give, not out of regret or compulsion. For God loves a cheerful giver. (2 Corinthians 9:7)",
        "సణుగుకొనకయు బలవంతముగా కాకయు ప్రతివాడును తన హృదయములో నిశ్చయించుకొనిన ప్రకారము ఇయ్యవలెను; దేవుడు ఉత్సాహముగా ఇచ్చువానిని ప్రేమించును. (2 కొరింథీయులకు 9:7)",
      ),
    },
  },
  prayer: {
    key: "prayer", path: "/prayer", title: bi("Prayer request", "ప్రార్థన విన్నపం"),
    fields: [
      { key: "intro", label: "Introduction", kind: "text" },
      { key: "thanks", label: "Message after sending", kind: "text" },
    ],
    defaults: {
      intro: bi(
        "How can we pray for you? Your request goes only to our pastors and prayer team, and is kept confidential.",
        "మేము మీ కోసం ఎలా ప్రార్థించాలి? మీ విన్నపం మా పాస్టర్లకు మరియు ప్రార్థన బృందానికి మాత్రమే చేరుతుంది, గోప్యంగా ఉంచబడుతుంది.",
      ),
      thanks: bi(
        "Thank you. We have received your request and will be praying for you.",
        "ధన్యవాదాలు. మీ విన్నపం మాకు చేరింది. మేము మీ కోసం ప్రార్థిస్తాము.",
      ),
    },
  },
  site: {
    key: "site", path: "/", title: bi("Whole website", "మొత్తం వెబ్‌సైట్"),
    fields: [
      { key: "description", label: "Short description (shown in Google results)", kind: "text" },
      { key: "footer", label: "Footer text", kind: "text" },
    ],
    defaults: {
      description: bi(
        "{church}, Manikonda, Hyderabad. Telugu and English worship every {times}. Sermons, live services, prayer requests and more.",
        "{church}, మణికొండ, హైదరాబాద్. ప్రతి {times} తెలుగు మరియు ఇంగ్లీష్ ఆరాధన. ప్రసంగాలు, ప్రత్యక్ష ప్రసారాలు, ప్రార్థన విన్నపాలు.",
      ),
      footer: bi("Jesus Christ is the same yesterday and today and forever. (Hebrews 13:8)", "యేసుక్రీస్తు నిన్న, నేడు, ఒక్కటేరీతిగా ఉన్నాడు; అవును యుగయుగములకును ఒక్కటే రీతిగా ఉండును. (హెబ్రీయులకు 13:8)"),
    },
  },
};

/** A page's text: the saved content, with the starting text for any field not filled in yet. */
export function withDefaults(key: SitePageKey, saved: Partial<PageContent> | null | undefined): PageContent {
  const out: PageContent = {};
  for (const f of PAGES[key].fields) {
    const d = PAGES[key].defaults[f.key] ?? bi("", "");
    const s = saved?.[f.key];
    out[f.key] = s && typeof s === "object" ? { en: String(s.en ?? ""), te: String(s.te ?? "") } : { ...d };
  }
  return out;
}

export interface ChurchFacts { name: string; nameTe: string; pastorName: string; serviceTimes: string; address: string }

/** Fills `{church}`, `{pastor}`, `{times}`, `{address}` with the church's details (Telugu name in Telugu text). */
export function fill(text: string, c: ChurchFacts, lang: "en" | "te"): string {
  let name = lang === "te" && c.nameTe ? c.nameTe : c.name;
  // "చర్చ్" + "కు" would merge into a conjunct ("చర్చ్కు"); a zero-width non-joiner keeps the halant visible.
  if (lang === "te" && name.endsWith("\u0C4D")) name += "\u200C";
  return text
    .replaceAll("{church}", name)
    .replaceAll("{pastor}", c.pastorName || (lang === "te" ? "మా పాస్టర్" : "our pastor"))
    .replaceAll("{times}", c.serviceTimes || (lang === "te" ? "ఆదివారం" : "Sunday"))
    .replaceAll("{address}", c.address || (lang === "te" ? "మా సంఘ భవనం" : "our church building"));
}
