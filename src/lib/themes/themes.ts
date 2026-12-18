import { DEFAULT_CALENDAR, occasionOn, withCalendarDefaults, type CalendarSettings, type FestivalId, type Occasion, type OccasionId } from "./calendar";

/**
 * Website and app themes (D-034). A theme is a few base colours; the full colour scales are mixed from them in
 * globals.css. Everyday themes are the year-round look; festival themes follow the church calendar.
 *
 * site.primary — the dark colour (header, hero, headings), at the "600" step of its scale
 * site.accent  — buttons and highlights on the website, at the "400" step (dark text sits on it)
 * site.mark    — the greeting strip and the festival art
 * app          — the app's accent (buttons, active tabs), at the "500" step
 */
export type MotifId = "flame" | "star" | "sparkles" | "crown" | "cross" | "palm" | "grape" | "door" | "sunrise" | "cloud" | "book" | "wheat" | "church";

export const EVERYDAY = ["classic", "royal", "olive", "burgundy", "teal"] as const;
export type EverydayId = (typeof EVERYDAY)[number];
export type ThemeId = EverydayId | FestivalId;

export interface ThemeDef {
  id: ThemeId;
  name: string;
  nameTe: string;
  site: { primary: string; accent: string; mark: string };
  app: string;
  /** The festival art (see icons.tsx) */
  icon?: MotifId;
}

const T = (id: ThemeId, name: string, nameTe: string, primary: string, accent: string, mark: string, app: string, icon?: MotifId): ThemeDef =>
  ({ id, name, nameTe, site: { primary, accent, mark }, app, icon });

export const THEMES: Record<ThemeId, ThemeDef> = {
  classic: T("classic", "Navy & gold", "నేవీ & బంగారు", "#334465", "#c99b3a", "#b8862b", "#b88a28"),
  royal: T("royal", "Royal purple", "రాజ ఊదా", "#5b3d96", "#e0b44f", "#9a78d6", "#7f58c9"),
  olive: T("olive", "Olive & cream", "ఆలివ్ & క్రీమ్", "#5d7030", "#d6b04a", "#8fa23e", "#789034"),
  burgundy: T("burgundy", "Burgundy", "బర్గండీ", "#7f2a3c", "#e0b04f", "#b23d52", "#ab3a4f"),
  teal: T("teal", "Deep teal", "లోతైన టీల్", "#1d6e72", "#e6b450", "#2fa3a0", "#1e9c9a"),

  advent: T("advent", "Advent", "ఆగమన కాలం", "#4a43a0", "#e7a3bf", "#7a6fd0", "#6a5fc8", "flame"),
  christmas: T("christmas", "Christmas", "క్రిస్మస్", "#1f6e47", "#f0c048", "#c8323a", "#2f9157", "star"),
  newYear: T("newYear", "New Year", "నూతన సంవత్సరం", "#2e3d80", "#f0cf7a", "#a28fe0", "#5470c8", "sparkles"),
  epiphany: T("epiphany", "Epiphany", "ప్రత్యక్షత పండుగ", "#27419a", "#f2c94c", "#e0ad2e", "#4062c8", "crown"),
  lent: T("lent", "Lent", "శ్రమల కాలం", "#5a4775", "#cdb8e0", "#8468a6", "#7d62a3", "cross"),
  palm: T("palm", "Palm Sunday", "మట్టల ఆదివారం", "#2f7038", "#e0c64e", "#57a843", "#4a9c3c", "palm"),
  holyWeek: T("holyWeek", "Holy Week", "పరిశుద్ధ వారం", "#5c3457", "#d4b89c", "#93548a", "#8a4f80", "cross"),
  goodFriday: T("goodFriday", "Good Friday", "శుభ శుక్రవారం", "#3a3840", "#bdbac4", "#8a2630", "#66605a", "cross"),
  passover: T("passover", "Passover", "పస్కా పండుగ", "#2a559a", "#d4dcf0", "#a33242", "#3a6fc4", "door"),
  easter: T("easter", "Easter", "పునరుత్థాన పండుగ", "#2b8a72", "#f6d35a", "#e0aa20", "#34a37f", "sunrise"),
  ascension: T("ascension", "Ascension", "ఆరోహణ పండుగ", "#2c6fae", "#f0d27a", "#6cb2e8", "#3d8fd6", "cloud"),
  pentecost: T("pentecost", "Pentecost", "పెంతెకొస్తు పండుగ", "#a82a22", "#ffb347", "#f06a24", "#dd4e12", "flame"),
  reformation: T("reformation", "Reformation Day", "సంస్కరణ దినం", "#842626", "#e6c264", "#c23a30", "#b83a2e", "book"),
  harvest: T("harvest", "Harvest Festival", "పంట కోత పండుగ", "#845224", "#f0b54a", "#cc7a22", "#c27420", "wheat"),
  anniversary: T("anniversary", "Church anniversary", "చర్చి వార్షికోత్సవం", "#2f478a", "#ecc663", "#d19a2e", "#c79a2c", "church"),
  communion: T("communion", "Holy Communion", "ప్రభు రాత్రి భోజనం", "#6e2448", "#ecc77a", "#a83a6c", "#9e3866", "grape"),
};
export const isTheme = (id: unknown): id is ThemeId => typeof id === "string" && id in THEMES;

/** The greeting for each occasion, English and Telugu. {n} = years (church anniversary). */
export const GREETINGS: Record<OccasionId, { en: string; te: string }> = {
  watchNight: { en: "Watch Night — thanking God for the year gone by", te: "వాచ్ నైట్ — గడచిన సంవత్సరానికై దేవునికి కృతజ్ఞతలు" },
  newYear: { en: "Happy New Year — His mercies are new every morning", te: "నూతన సంవత్సర శుభాకాంక్షలు — ఆయన కృప ప్రతి ఉదయం నూతనమైనది" },
  epiphany: { en: "Epiphany — Christ, the Light to the nations", te: "ప్రత్యక్షత పండుగ — జనములకు వెలుగైన క్రీస్తు" },
  ashWednesday: { en: "Ash Wednesday — Lent begins", te: "భస్మ బుధవారం — శ్రమల కాలం ఆరంభం" },
  lent: { en: "Lent — a season of prayer and repentance", te: "శ్రమల కాలం — ప్రార్థన మరియు మారుమనస్సు కాలం" },
  palm: { en: "Hosanna! Palm Sunday", te: "హోసన్నా! మట్టల ఆదివారం" },
  holyWeek: { en: "Holy Week — the road to the cross", te: "పరిశుద్ధ వారం — సిలువ మార్గం" },
  maundy: { en: "Maundy Thursday — do this in remembrance of me", te: "పవిత్ర గురువారం — నన్ను జ్ఞాపకము చేసుకొనుటకై దీనిని చేయుడి" },
  goodFriday: { en: "Good Friday — It is finished", te: "శుభ శుక్రవారం — సమాప్తమైనది" },
  passover: { en: "Passover — Christ, our Passover lamb", te: "పస్కా పండుగ — మన పస్కా గొర్రెపిల్ల క్రీస్తు" },
  easterDay: { en: "He is risen! Happy Easter", te: "ఆయన లేచియున్నాడు! పునరుత్థాన పండుగ శుభాకాంక్షలు" },
  easterWeek: { en: "Easter — He is risen indeed", te: "ఈస్టర్ — ఆయన నిజముగా లేచియున్నాడు" },
  ascension: { en: "Ascension Day — Christ is exalted", te: "ఆరోహణ పండుగ — క్రీస్తు హెచ్చింపబడెను" },
  pentecost: { en: "Pentecost — the Holy Spirit poured out", te: "పెంతెకొస్తు పండుగ — పరిశుద్ధాత్మ కుమ్మరింపు" },
  reformation: { en: "Reformation Day — saved by grace through faith", te: "సంస్కరణ దినం — విశ్వాసము ద్వారా కృపచేతనే రక్షణ" },
  harvest: { en: "Harvest Festival — thanks to the Lord of the harvest", te: "పంట కోత పండుగ — కోత యజమానునికి కృతజ్ఞతలు" },
  anniversary: { en: "Celebrating {n} years of God's faithfulness", te: "{n} సంవత్సరాల దేవుని నమ్మకత్వపు వార్షికోత్సవం" },
  communion: { en: "Holy Communion Sunday", te: "ప్రభు రాత్రి భోజన ఆదివారం" },
  advent: { en: "Advent — preparing for the coming of Christ", te: "ఆగమన కాలం — క్రీస్తు రాకడ కొరకు సిద్ధపడుట" },
  christmasDay: { en: "Merry Christmas — unto us a Saviour is born", te: "క్రిస్మస్ శుభాకాంక్షలు — రక్షకుడు మనకొరకు జన్మించెను" },
  christmas: { en: "Christmas — joy to the world", te: "క్రిస్మస్ — లోకమునకు ఆనందం" },
};

export function greeting(o: Occasion): { en: string; te: string } {
  const g = o.id === "anniversary" && !o.years ? { en: "Church anniversary", te: "చర్చి వార్షికోత్సవం" } : GREETINGS[o.id];
  const n = String(o.years ?? "");
  return { en: g.en.replace("{n}", n), te: g.te.replace("{n}", n) };
}

// ---------- Settings ----------

export interface ThemeChoice {
  /** The year-round look */
  base: EverydayId;
  /** Change with the church calendar */
  festivals: boolean;
  /** A theme fixed by an admin ("" = automatic), until a day (inclusive; "" = until changed) */
  pin: ThemeId | "";
  pinUntil: string;
}

export interface ThemeSettings {
  /** One choice for the website and the app, or each its own */
  together: boolean;
  website: ThemeChoice;
  app: ThemeChoice;
  /** Show the festival greeting strip on the website */
  greeting: boolean;
  calendar: CalendarSettings;
}

export const DEFAULT_CHOICE: ThemeChoice = { base: "classic", festivals: true, pin: "", pinUntil: "" };
export const DEFAULT_THEME_SETTINGS: ThemeSettings = {
  together: true, website: DEFAULT_CHOICE, app: DEFAULT_CHOICE, greeting: true, calendar: DEFAULT_CALENDAR,
};

function choice(c: Partial<ThemeChoice> | undefined): ThemeChoice {
  const x = { ...DEFAULT_CHOICE, ...(c ?? {}) };
  return {
    base: (EVERYDAY as readonly string[]).includes(x.base) ? x.base : "classic",
    festivals: x.festivals !== false,
    pin: isTheme(x.pin) ? x.pin : "",
    pinUntil: typeof x.pinUntil === "string" ? x.pinUntil : "",
  };
}

export function withThemeDefaults(t: Partial<ThemeSettings> | undefined | null): ThemeSettings {
  return {
    together: t?.together !== false,
    website: choice(t?.website),
    app: choice(t?.app),
    greeting: t?.greeting !== false,
    calendar: withCalendarDefaults(t?.calendar),
  };
}

export interface ActiveTheme {
  theme: ThemeDef;
  /** The festival or season behind it (also when a festival theme is fixed by hand) */
  occasion: Occasion | null;
  pinned: boolean;
}

/** The theme the website or the app shows on `day` (church time zone, "YYYY-MM-DD"). */
export function activeTheme(settings: Partial<ThemeSettings> | undefined | null, target: "website" | "app", day: string): ActiveTheme {
  const s = withThemeDefaults(settings);
  const c = target === "app" && !s.together ? s.app : s.website;
  if (c.pin && (!c.pinUntil || day <= c.pinUntil)) {
    const today = occasionOn(day, { ...s.calendar, off: [] });
    // A fixed festival theme still greets: with today's occasion when it is that festival, else its main one.
    const occasion = (EVERYDAY as readonly string[]).includes(c.pin) ? null
      : today?.festival === c.pin ? today : { id: mainOccasion[c.pin as FestivalId], festival: c.pin as FestivalId, start: day, end: day, priority: 0 };
    return { theme: THEMES[c.pin], occasion, pinned: true };
  }
  const occasion = c.festivals ? occasionOn(day, s.calendar) : null;
  return { theme: THEMES[occasion ? occasion.festival : c.base], occasion, pinned: false };
}

const mainOccasion: Record<FestivalId, OccasionId> = {
  newYear: "newYear", epiphany: "epiphany", lent: "lent", palm: "palm", holyWeek: "holyWeek", passover: "passover",
  goodFriday: "goodFriday", easter: "easterDay", ascension: "ascension", pentecost: "pentecost", reformation: "reformation",
  harvest: "harvest", anniversary: "anniversary", communion: "communion", advent: "advent", christmas: "christmasDay",
};

/** Short names for the calendar list in Settings. */
export const OCCASION_NAMES: Record<OccasionId, { en: string; te: string }> = {
  watchNight: { en: "Watch Night", te: "వాచ్ నైట్" },
  newYear: { en: "New Year's Day", te: "నూతన సంవత్సర దినం" },
  epiphany: { en: "Epiphany", te: "ప్రత్యక్షత పండుగ" },
  ashWednesday: { en: "Ash Wednesday", te: "భస్మ బుధవారం" },
  lent: { en: "Lent", te: "శ్రమల కాలం" },
  palm: { en: "Palm Sunday", te: "మట్టల ఆదివారం" },
  holyWeek: { en: "Holy Week", te: "పరిశుద్ధ వారం" },
  maundy: { en: "Maundy Thursday", te: "పవిత్ర గురువారం" },
  goodFriday: { en: "Good Friday & Holy Saturday", te: "శుభ శుక్రవారం & పరిశుద్ధ శనివారం" },
  passover: { en: "Passover", te: "పస్కా పండుగ" },
  easterDay: { en: "Easter Sunday", te: "ఈస్టర్ ఆదివారం" },
  easterWeek: { en: "Easter week", te: "ఈస్టర్ వారం" },
  ascension: { en: "Ascension Day", te: "ఆరోహణ పండుగ" },
  pentecost: { en: "Pentecost", te: "పెంతెకొస్తు పండుగ" },
  reformation: { en: "Reformation Day", te: "సంస్కరణ దినం" },
  harvest: { en: "Harvest Festival", te: "పంట కోత పండుగ" },
  anniversary: { en: "Church anniversary", te: "చర్చి వార్షికోత్సవం" },
  communion: { en: "Holy Communion Sunday", te: "ప్రభు రాత్రి భోజన ఆదివారం" },
  advent: { en: "Advent", te: "ఆగమన కాలం" },
  christmasDay: { en: "Christmas Eve to 26 December", te: "క్రిస్మస్ ముందు రోజు నుండి డిసెంబర్ 26" },
  christmas: { en: "Christmas season", te: "క్రిస్మస్ కాలం" },
};

/**
 * True when a colour is too light for white text: contrast with white under 4:1 (WCAG relative luminance).
 * The greeting strip shows such colours bright with dark text (5.8:1 or more for every theme); darker ones
 * carry white text on a slightly deepened strip (5.3:1 or more).
 */
export function isLightColour(hex: string): boolean {
  const m = /^#?([0-9a-f]{6})$/i.exec(hex.trim());
  if (!m) return false;
  const n = parseInt(m[1], 16);
  const lin = (c: number) => { const x = c / 255; return x <= 0.03928 ? x / 12.92 : ((x + 0.055) / 1.055) ** 2.4; };
  const L = 0.2126 * lin(n >> 16) + 0.7152 * lin((n >> 8) & 255) + 0.0722 * lin(n & 255);
  return 1.05 / (L + 0.05) < 4;
}
