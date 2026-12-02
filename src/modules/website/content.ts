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

/**
 * line / text: English. plain / url: as typed (phone, email, link). image: a photo (its web address).
 * select: one of `options`. verse / verseRef: a Bible verse, Telugu and English.
 * maps: a Google Maps link with a "Fetch" button that fills the place's name, address and pin (D-031);
 * embed: Google Maps' "Embed a map" code; the map shown on the website, and the place's name, pin and listing read from it;
 * videoPin / shortPins: a video fixed in the Home featured slot / in each Shorts slot, or automatic (D-033);
 * hidden: kept with the page but not shown in the editor (the pin's coordinates, the place's listing id).
 * biline / bitext: a heading / paragraphs in English with the Telugu shown beside it (About page, D-030).
 */
export type FieldKind = "line" | "text" | "plain" | "url" | "maps" | "embed" | "hidden" | "videoPin" | "shortPins" | "image" | "select" | "verse" | "verseRef" | "biline" | "bitext";
export interface FieldDef {
  key: string;
  label: string;
  kind: FieldKind;
  help?: string;
  options?: { value: string; label: string }[];
  /** A heading shown above this field in the editor, starting a new group */
  section?: string;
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
export const isBilingual = (k: FieldKind) => k === "verse" || k === "verseRef" || k === "biline" || k === "bitext";

const en = (text: string): Bi => ({ en: text, te: "" });
const bi = (english: string, telugu: string): Bi => ({ en: english, te: telugu });

export const PAGES: Record<SitePageKey, PageDef> = {
  home: {
    key: "home", path: "/", title: "Home",
    fields: [
      { key: "heroImage", label: "Banner photo", kind: "image", help: "A wide photo of the church (at least 1600 pixels wide). Shown behind the main heading, darkened so the text stays readable." },
      { key: "heroTitle", label: "Main heading", kind: "line" },
      { key: "heroText", label: "Text under the heading", kind: "text" },
      { key: "welcomeTitle", label: "Welcome heading", kind: "line" },
      { key: "welcomeText", label: "Welcome message", kind: "text", help: "A blank line starts a new paragraph." },
      { key: "verse", label: "Verse of welcome", kind: "verse" },
      { key: "verseRef", label: "Verse reference", kind: "verseRef" },
    ],
    defaults: {
      heroImage: en(""),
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
      { key: "photo", label: "Church photo", kind: "image", help: "The church gathered together, or the hall. Shown under the introduction." },
      { key: "intro", label: "Introduction", kind: "bitext" },
      { key: "purposeTitle", label: "Why the church began (heading)", kind: "biline" },
      { key: "purpose", label: "Why the church began", kind: "bitext", help: "A blank line starts a new paragraph." },
      { key: "wordTitle", label: "God's Word (heading)", kind: "biline" },
      { key: "word", label: "God's Word", kind: "bitext" },
      { key: "wordVerse", label: "God's Word: verse", kind: "verse" },
      { key: "wordVerseRef", label: "God's Word: verse reference", kind: "verseRef" },
      { key: "actsTitle", label: "Community (heading)", kind: "biline" },
      { key: "acts", label: "Community", kind: "bitext" },
      { key: "actsVerse", label: "Community: verse", kind: "verse" },
      { key: "actsVerseRef", label: "Community: verse reference", kind: "verseRef" },
      { key: "pillarsTitle", label: "What we give ourselves to (heading)", kind: "biline" },
      { key: "pillars", label: "What we give ourselves to", kind: "bitext", help: "One per line: \"Title: description\". Keep the Telugu lines in the same order as the English." },
      { key: "story", label: "Our story", kind: "bitext", help: "How and when the church began, and what God has done since. Left empty, this part is hidden." },
      { key: "beliefs", label: "What we believe", kind: "bitext", help: "One belief per line, the Telugu in the same order." },
      { key: "pastorTitle", label: "Pastor heading", kind: "biline" },
      { key: "pastorPhoto", label: "Pastor's photo", kind: "image", help: "A portrait (it is shown square)." },
      { key: "pastorText", label: "About the pastor", kind: "bitext", help: "A few lines: calling, family, ministry. Left empty, only the name and photo are shown." },
    ],
    defaults: {
      photo: en(""),
      intro: bi(
        "{church} is a Bible-believing church in Manikonda, Hyderabad, led by {pastor}. We gather every week to worship Jesus Christ, to be shaped by the Word of God and to live as one family in the Holy Spirit.",
        "{church} హైదరాబాద్‌లోని మణికొండలో {pastor} గారి నాయకత్వంలో ఉన్న బైబిల్‌ను నమ్మే సంఘం. యేసుక్రీస్తును ఆరాధించడానికి, దేవుని వాక్యం ద్వారా రూపుదిద్దుకోవడానికి, పరిశుద్ధాత్మలో ఒకే కుటుంబంగా జీవించడానికి మేము ప్రతి వారం కలుసుకుంటాము.",
      ),
      purposeTitle: bi("Why our church began", "మా సంఘం ఎందుకు ప్రారంభమైంది"),
      purpose: bi(
        "{church} began with one desire: to be a church that is true to God's Word, and a community built the way the Holy Spirit built the first church in the book of Acts.\n\nWe want everything we do (our worship, our teaching, our fellowship and our care for one another) to come from the Bible, and to be led by the Holy Spirit rather than by tradition or trends.",
        "దేవుని వాక్యానికి నమ్మకంగా ఉండే సంఘంగా, అపొస్తలుల కార్యముల గ్రంథంలో పరిశుద్ధాత్మ మొదటి సంఘాన్ని నిర్మించిన విధంగానే నిర్మించబడిన సహవాసంగా ఉండాలనే ఒకే ఆశతో {church} ప్రారంభమైంది.\n\nమేము చేసే ప్రతిదీ (మా ఆరాధన, బోధ, సహవాసం, ఒకరిపట్ల ఒకరు చూపే శ్రద్ధ) బైబిల్ నుండే రావాలని, సంప్రదాయాలు లేదా పోకడలు కాకుండా పరిశుద్ధాత్మ నడిపింపుతో జరగాలని మేము కోరుకుంటున్నాము.",
      ),
      wordTitle: bi("True to God's Word", "దేవుని వాక్యానికి నమ్మకంగా"),
      word: bi(
        "The Bible is God's Word. It is the final authority for what we believe and how we live. Our sermons open the Scriptures verse by verse, in Telugu and English, so that every member can read, understand and obey God's Word for themselves.",
        "బైబిల్ దేవుని వాక్యం. మేము ఏమి నమ్ముతామో, ఎలా జీవిస్తామో దానికి అదే అంతిమ అధికారం. ప్రతి సభ్యుడు దేవుని వాక్యాన్ని స్వయంగా చదివి, అర్థం చేసుకుని, దానికి లోబడేలా మా ప్రసంగాలు లేఖనాలను వచనం వెంబడి వచనంగా తెలుగులోను ఇంగ్లీష్‌లోను వివరిస్తాయి.",
      ),
      wordVerse: bi("Your word is a lamp to my feet and a light to my path.", "నీ వాక్యము నా పాదములకు దీపమును నా త్రోవకు వెలుగునై యున్నది."),
      wordVerseRef: bi("Psalm 119:105", "కీర్తనలు 119:105"),
      actsTitle: bi("A community like the first church", "ఆది సంఘం వంటి సహవాసం"),
      acts: bi(
        "In Acts 2, the Holy Spirit came upon the believers and a new kind of family was born. They learned together, ate together, prayed together and shared what they had, and the Lord added to their number every day.\n\nThat is the community we pray for: not a crowd that meets once a week, but a family that belongs to one another, cares for one another and welcomes everyone God brings.",
        "అపొస్తలుల కార్యములు 2వ అధ్యాయంలో పరిశుద్ధాత్మ విశ్వాసులపై దిగివచ్చినప్పుడు ఒక కొత్త కుటుంబం పుట్టింది. వారు కలిసి నేర్చుకున్నారు, కలిసి భోజనం చేశారు, కలిసి ప్రార్థించారు, తమకున్నదానిని పంచుకున్నారు; ప్రభువు అనుదినము రక్షణ పొందుచున్నవారిని వారితో చేర్చుచుండెను.\n\nమేము ప్రార్థించే సహవాసం అదే: వారానికి ఒకసారి కలిసే గుంపు కాదు, ఒకరికొకరు చెందిన, ఒకరినొకరు చూసుకునే, దేవుడు తీసుకువచ్చే ప్రతి ఒక్కరినీ ఆహ్వానించే కుటుంబం.",
      ),
      actsVerse: bi(
        "They devoted themselves to the apostles' teaching and to the fellowship, to the breaking of bread and to prayer.",
        "వీరు అపొస్తలుల బోధయందును సహవాసమందును, రొట్టె విరుచుటయందును ప్రార్థన చేయుటయందును ఎడతెగక యుండిరి.",
      ),
      actsVerseRef: bi("Acts 2:42", "అపొస్తలుల కార్యములు 2:42"),
      pillarsTitle: bi("What we give ourselves to", "మేము దేనికి అంకితమై ఉన్నాము"),
      pillars: bi(
        "The Word: the Bible taught faithfully, as the apostles taught it (Acts 2:42)\nFellowship: one family, sharing life together (Acts 2:42)\nBreaking of bread: the Lord's Supper, and meals in our homes (Acts 2:46)\nPrayer: praying together, in church and in our homes (Acts 2:42)\nGenerosity: caring for every need among us (Acts 2:44-45)\nWorship: praising God with glad and sincere hearts (Acts 2:46-47)\nWelcome: receiving everyone the Lord adds to His church (Acts 2:47)",
        "వాక్యం: అపొస్తలులు బోధించిన విధంగా బైబిల్‌ను నమ్మకంగా బోధించడం (అపొ. కా. 2:42)\nసహవాసం: ఒకే కుటుంబంగా జీవితాన్ని పంచుకోవడం (అపొ. కా. 2:42)\nరొట్టె విరుచుట: ప్రభువు బల్ల, మా ఇళ్లలో కలిసి భోజనం (అపొ. కా. 2:46)\nప్రార్థన: సంఘంలోను మా ఇళ్లలోను కలిసి ప్రార్థించడం (అపొ. కా. 2:42)\nఉదారత: మాలో ప్రతి అవసరాన్ని పట్టించుకోవడం (అపొ. కా. 2:44-45)\nఆరాధన: ఆనందముతోను నిష్కపటమైన హృదయముతోను దేవుని స్తుతించడం (అపొ. కా. 2:46-47)\nఆహ్వానం: ప్రభువు తన సంఘానికి చేర్చే ప్రతి ఒక్కరినీ స్వీకరించడం (అపొ. కా. 2:47)",
      ),
      story: bi("", ""),
      beliefs: bi(
        "The Bible is the inspired Word of God.\nThere is one God: Father, Son and Holy Spirit.\nJesus Christ died for our sins and rose again.\nWe are saved by grace through faith in Jesus.\nThe Holy Spirit lives in every believer and empowers the church.\nJesus will come again.",
        "బైబిల్ దేవుని ప్రేరేపిత వాక్యము.\nదేవుడు ఒక్కడే: తండ్రి, కుమారుడు, పరిశుద్ధాత్మ.\nయేసుక్రీస్తు మన పాపముల కొరకు మరణించి తిరిగి లేచెను.\nయేసునందు విశ్వాసము ద్వారా కృపచేతనే రక్షణ.\nపరిశుద్ధాత్మ ప్రతి విశ్వాసిలో నివసించి సంఘాన్ని బలపరచును.\nయేసు మరల వచ్చును.",
      ),
      pastorTitle: bi("Our pastor", "మా పాస్టర్"),
      pastorPhoto: en(""),
      pastorText: bi("", ""),
    },
  },
  visit: {
    key: "visit", path: "/visit", title: "Visit us",
    fields: [
      { key: "mapsUrl", label: "Google Maps link of the venue", kind: "maps", help: "In Google Maps, open the venue → Share → Copy link, paste it here and press Fetch. The name, address and pin are filled in, and the website's map, directions and address use them." },
      { key: "mapEmbed", label: "Map on the website (Google Maps embed code)", kind: "embed", help: "Optional, for the exact map: in Google Maps, open the venue → Share → Embed a map → Copy HTML, and paste it here. The venue's name and pin are read from it." },
      { key: "placeName", label: "Venue name", kind: "line" },
      { key: "address", label: "Address (shown on the website)", kind: "text", help: "Left empty, the address from Settings is used." },
      { key: "lat", label: "Pin latitude", kind: "hidden" },
      { key: "lng", label: "Pin longitude", kind: "hidden" },
      { key: "cid", label: "Google Maps listing", kind: "hidden" },
      { key: "photo", label: "Photo of the venue", kind: "image", help: "The building or entrance, so visitors recognise it." },
      { key: "intro", label: "Introduction", kind: "text" },
      { key: "expect", label: "What to expect", kind: "text", help: "A blank line starts a new paragraph." },
      { key: "directions", label: "Directions and parking", kind: "text", help: "Landmarks, which floor or entrance, where to park. Left empty, this part is hidden." },
      { key: "phone", label: "Phone (shown on the site)", kind: "plain" },
      { key: "whatsapp", label: "WhatsApp number (with country code, e.g. 919876543210)", kind: "plain" },
      { key: "email", label: "Email (shown on the site)", kind: "plain" },
    ],
    defaults: {
      mapsUrl: en(""),
      mapEmbed: en(""),
      placeName: en(""),
      address: en(""),
      lat: en(""),
      lng: en(""),
      cid: en(""),
      photo: en(""),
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
      { key: "facebook", label: "Facebook page link", kind: "url", section: "Social media" },
      { key: "instagram", label: "Instagram link", kind: "url" },
      { key: "whatsapp", label: "WhatsApp channel or group link", kind: "url" },
      { key: "x", label: "X (Twitter) link", kind: "url" },
      { key: "youtube", label: "Main YouTube channel", kind: "url", section: "YouTube on the website", help: "The church's channel link or @handle. Its recorded live streams fill Sermons, its live stream the Live page, and the footer links to it. Left empty, the channel connected in Settings → Live streaming is used." },
      { key: "featuredPin", label: "Video on the Home page", kind: "videoPin", help: "Automatic shows the latest sermon (or the next live stream). Fix a video to keep it there until you set it back to Automatic. While the church is live, the live stream is shown." },
      { key: "shortsMode", label: "YouTube Shorts on the Home page", kind: "select", options: [
        { value: "latest", label: "Latest Shorts" }, { value: "popular", label: "Most watched Shorts" }, { value: "off", label: "Don't show Shorts" },
      ] },
      { key: "shortsCount", label: "How many Shorts", kind: "select", options: [
        { value: "4", label: "4" }, { value: "6", label: "6" }, { value: "8", label: "8" }, { value: "12", label: "12" },
      ] },
      { key: "shortsPins", label: "Shorts slots", kind: "shortPins", help: "Each slot is Automatic (the next Short, latest or most watched) or fixed to a Short you choose." },
      { key: "shortsChannels", label: "More channels for Shorts", kind: "text", help: "Optional. One channel link or @handle per line (up to 10). Their Shorts are shown with those of the main channel and the channel connected in Settings." },
      { key: "shortMaxMinutes", label: "Count videos as Shorts up to", kind: "select", help: "YouTube doesn't mark Shorts, so videos up to this length (that weren't live streams) count as Shorts.", options: [
        { value: "1", label: "1 minute" }, { value: "2", label: "2 minutes" }, { value: "3", label: "3 minutes" }, { value: "5", label: "5 minutes" }, { value: "10", label: "10 minutes" },
      ] },
      { key: "shortsRefresh", label: "Check for new Shorts", kind: "select", help: "How often the website asks YouTube for new Shorts. The Live page still checks every 2 minutes, so a service shows up straight away.", options: [
        { value: "30", label: "Every 30 minutes" }, { value: "60", label: "Every hour" }, { value: "120", label: "Every 2 hours" }, { value: "360", label: "Every 6 hours" }, { value: "720", label: "Every 12 hours" }, { value: "1440", label: "Once a day" },
      ] },
    ],
    defaults: {
      description: en("{church}, Manikonda, Hyderabad. Telugu and English worship every {times}. Sermons, live services, prayer requests and more."),
      footerVerse: bi("Jesus Christ is the same yesterday and today and forever.", "యేసుక్రీస్తు నిన్న, నేడు, ఒక్కటేరీతిగా ఉన్నాడు; అవును యుగయుగములకును ఒక్కటే రీతిగా ఉండును."),
      footerVerseRef: bi("Hebrews 13:8", "హెబ్రీయులకు 13:8"),
      youtube: en(""),
      facebook: en(""),
      instagram: en(""),
      whatsapp: en(""),
      x: en(""),
      shortsMode: en("latest"),
      shortsCount: en("6"),
      featuredPin: en(""),
      shortsPins: en(""),
      shortsChannels: en(""),
      shortMaxMinutes: en("5"),
      shortsRefresh: en("60"),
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

/** Fills `{church}`, `{pastor}`, `{times}`, `{address}` with the church's details (the Telugu name in Telugu text). */
export function fill(text: string, c: ChurchFacts, lang: "en" | "te" = "en"): string {
  const te = lang === "te";
  return text
    .replaceAll("{church}", te && c.nameTe ? c.nameTe : c.name)
    .replaceAll("{pastor}", c.pastorName || (te ? "మా పాస్టర్" : "our pastor"))
    .replaceAll("{times}", c.serviceTimes || (te ? "ఆదివారం" : "Sunday"))
    .replaceAll("{address}", c.address || (te ? "మా సంఘ భవనం" : "our church building"));
}
