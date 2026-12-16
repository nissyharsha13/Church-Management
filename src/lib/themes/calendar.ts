/**
 * The church calendar behind the festival themes (D-034). Pure date arithmetic on "YYYY-MM-DD" strings
 * (UTC dates, so no time zone or clock is read here): callers pass "today" in the church's time zone.
 *
 * Moving dates: Easter by the Gregorian computus; Lent, Palm Sunday, Holy Week, Ascension and Pentecost
 * from Easter; Passover (15–22 Nisan) by Gauss's Pesach formula; Advent from Christmas. Fixed days:
 * New Year, Epiphany, Reformation Day. Church-set: Holy Communion Sundays, Harvest Festival, anniversary.
 */

/** A festival or season that can be switched on or off (each has its own theme). */
export const FESTIVALS = [
  "newYear", "epiphany", "lent", "palm", "holyWeek", "passover", "goodFriday", "easter",
  "ascension", "pentecost", "reformation", "harvest", "anniversary", "communion", "advent", "christmas",
] as const;
export type FestivalId = (typeof FESTIVALS)[number];

/** One day or run of days on the calendar. Several occasions can share a festival's theme. */
export type OccasionId =
  | "watchNight" | "newYear" | "epiphany" | "ashWednesday" | "lent" | "palm" | "holyWeek" | "maundy"
  | "goodFriday" | "passover" | "easterDay" | "easterWeek" | "ascension" | "pentecost" | "reformation"
  | "harvest" | "anniversary" | "communion" | "advent" | "christmasDay" | "christmas";

export interface Occasion {
  id: OccasionId;
  festival: FestivalId;
  /** First and last day, inclusive */
  start: string;
  end: string;
  /** Higher wins when occasions overlap: special days beat seasons. */
  priority: number;
  /** Church anniversary: how many years */
  years?: number;
}

export interface CalendarSettings {
  /** Festivals switched off */
  off: FestivalId[];
  /** When the Christmas look starts: 1 December (common in Indian churches), Advent Sunday, or Christmas Eve. */
  christmasFrom: "dec1" | "advent" | "eve";
  communion: {
    /** Which Sunday of the month: 1–4, 5 = the last Sunday, 0 = not shown */
    week: 0 | 1 | 2 | 3 | 4 | 5;
    /** "YYYY-MM" → another day that month ("YYYY-MM-DD"), or "" for no Communion that month */
    overrides: Record<string, string>;
  };
  harvest: { date: string; days: number; yearly: boolean };
  /** The day the church was founded ("YYYY-MM-DD"); its anniversary comes round every year */
  founded: string;
}

export const DEFAULT_CALENDAR: CalendarSettings = {
  off: [],
  christmasFrom: "dec1",
  communion: { week: 1, overrides: {} },
  harvest: { date: "", days: 1, yearly: false },
  founded: "",
};

export function withCalendarDefaults(c: Partial<CalendarSettings> | undefined): CalendarSettings {
  return {
    ...DEFAULT_CALENDAR,
    ...(c ?? {}),
    off: Array.isArray(c?.off) ? c.off.filter((f) => (FESTIVALS as readonly string[]).includes(f)) : [],
    communion: { ...DEFAULT_CALENDAR.communion, ...(c?.communion ?? {}), overrides: { ...(c?.communion?.overrides ?? {}) } },
    harvest: { ...DEFAULT_CALENDAR.harvest, ...(c?.harvest ?? {}) },
  };
}

// ---------- Date helpers (UTC, no clock) ----------

const DAY = 86_400_000;
const pad = (n: number) => String(n).padStart(2, "0");
export const isDay = (s: string) => /^\d{4}-\d{2}-\d{2}$/.test(s) && !Number.isNaN(Date.parse(`${s}T00:00:00Z`));
function ms(day: string) { return Date.parse(`${day}T00:00:00Z`); }
export function ymd(y: number, m: number, d: number): string {
  const t = new Date(Date.UTC(y, m - 1, d));
  return `${t.getUTCFullYear()}-${pad(t.getUTCMonth() + 1)}-${pad(t.getUTCDate())}`;
}
export function addDays(day: string, n: number): string {
  const t = new Date(ms(day) + n * DAY);
  return `${t.getUTCFullYear()}-${pad(t.getUTCMonth() + 1)}-${pad(t.getUTCDate())}`;
}
/** 0 = Sunday … 6 = Saturday */
export function weekday(day: string): number { return new Date(ms(day)).getUTCDay(); }
export function daysBetween(a: string, b: string): number { return Math.round((ms(b) - ms(a)) / DAY); }

/** Easter Sunday (Western churches), anonymous Gregorian algorithm. */
export function easter(year: number): string {
  const a = year % 19, b = Math.floor(year / 100), c = year % 100;
  const d = Math.floor(b / 4), e = b % 4, f = Math.floor((b + 8) / 25), g = Math.floor((b - f + 1) / 3);
  const h = (19 * a + b - d - g + 15) % 30, i = Math.floor(c / 4), k = c % 4;
  const l = (32 + 2 * e + 2 * i - h - k) % 7, m = Math.floor((a + 11 * h + 22 * l) / 451);
  const month = Math.floor((h + l - 7 * m + 114) / 31), day = ((h + l - 7 * m + 114) % 31) + 1;
  return ymd(year, month, day);
}

/** First day of Passover (15 Nisan; the Seder is the evening before), Gauss's formula, Gregorian date. */
export function passover(year: number): string {
  const a = (12 * year + 12) % 19, b = year % 4;
  const q = 20.0955877 + 1.5542418 * a + 0.25 * b - 0.003177794 * year;
  let day = Math.floor(q);
  const frac = q - day;
  const c = (day + 3 * year + 5 * b + 1) % 7;
  if (c === 2 || c === 4 || c === 6) day += 1;
  else if (c === 1 && a > 6 && frac >= 1367 / 2160) day += 2;
  else if (c === 0 && a > 11 && frac >= 23269 / 25920) day += 1;
  // `day` is a day of March in the Julian calendar; move to the Gregorian one.
  const shift = Math.floor(year / 100) - Math.floor(year / 400) - 2;
  return ymd(year, 3, day + shift);
}

/** The n-th Sunday (5 = last) of a month. */
export function nthSunday(year: number, month: number, n: number): string {
  if (n === 5) {
    const last = ymd(year, month + 1, 0);
    return addDays(last, -weekday(last));
  }
  const first = ymd(year, month, 1);
  return addDays(first, ((7 - weekday(first)) % 7) + (n - 1) * 7);
}

/** First Sunday of Advent: the fourth Sunday before Christmas. */
export function adventSunday(year: number): string {
  const xmas = ymd(year, 12, 25);
  return addDays(xmas, -(weekday(xmas) || 7) - 21);
}

/** Holy Communion Sunday of a month (or that month's chosen day), "" when none. */
export function communionDay(year: number, month: number, c: CalendarSettings["communion"]): string {
  const key = `${year}-${pad(month)}`;
  if (key in c.overrides) { const o = c.overrides[key]; return isDay(o) && o.startsWith(key) ? o : ""; }
  return c.week ? nthSunday(year, month, c.week) : "";
}

// ---------- The calendar ----------

/** Every occasion that starts in `year` (Christmas runs on into January). Switched-off festivals left out. */
export function occasionsForYear(year: number, cal: CalendarSettings): Occasion[] {
  const out: Occasion[] = [];
  const add = (id: OccasionId, festival: FestivalId, start: string, end: string, priority: number, extra: Partial<Occasion> = {}) => {
    if (!cal.off.includes(festival) && start <= end) out.push({ id, festival, start, end, priority, ...extra });
  };
  const e = easter(year);
  add("watchNight", "newYear", ymd(year, 12, 31), ymd(year, 12, 31), 90);
  add("newYear", "newYear", ymd(year, 1, 1), ymd(year, 1, 1), 90);
  add("epiphany", "epiphany", ymd(year, 1, 6), ymd(year, 1, 6), 80);
  add("ashWednesday", "lent", addDays(e, -46), addDays(e, -46), 55);
  add("lent", "lent", addDays(e, -45), addDays(e, -8), 40);
  add("palm", "palm", addDays(e, -7), addDays(e, -7), 95);
  add("holyWeek", "holyWeek", addDays(e, -6), addDays(e, -4), 60);
  add("maundy", "holyWeek", addDays(e, -3), addDays(e, -3), 92);
  add("goodFriday", "goodFriday", addDays(e, -2), addDays(e, -1), 100);
  const p = passover(year);
  add("passover", "passover", p, addDays(p, 7), 70);
  add("easterDay", "easter", e, e, 98);
  add("easterWeek", "easter", addDays(e, 1), addDays(e, 6), 65);
  add("ascension", "ascension", addDays(e, 39), addDays(e, 39), 85);
  add("pentecost", "pentecost", addDays(e, 49), addDays(e, 49), 85);
  add("reformation", "reformation", ymd(year, 10, 31), ymd(year, 10, 31), 75);

  if (isDay(cal.harvest.date)) {
    const [hy, hm, hd] = cal.harvest.date.split("-").map(Number);
    const start = cal.harvest.yearly ? ymd(year, hm, hd) : hy === year ? cal.harvest.date : "";
    const days = Math.min(Math.max(Math.round(cal.harvest.days) || 1, 1), 14);
    if (start) add("harvest", "harvest", start, addDays(start, days - 1), 82);
  }
  if (isDay(cal.founded)) {
    const [fy, fm, fd] = cal.founded.split("-").map(Number);
    if (year > fy) { const d = ymd(year, fm, fd); add("anniversary", "anniversary", d, d, 88, { years: year - fy }); }
  }
  for (let m = 1; m <= 12; m++) {
    const d = communionDay(year, m, cal.communion);
    if (d) add("communion", "communion", d, d, 78);
  }

  // Advent and Christmas. With Christmas from 1 December or Advent Sunday, the Christmas season covers Advent.
  const adv = adventSunday(year);
  const xmasStart = cal.christmasFrom === "eve" ? ymd(year, 12, 24) : cal.christmasFrom === "advent" ? adv : ymd(year, 12, 1);
  if (cal.christmasFrom !== "advent") add("advent", "advent", adv, addDays(xmasStart < adv ? adv : xmasStart, -1), 40);
  add("christmas", "christmas", xmasStart, ymd(year + 1, 1, 5), 50);
  add("christmasDay", "christmas", ymd(year, 12, 24), ymd(year, 12, 26), 96);
  return out;
}

/** The occasion that sets the look on `day` (the highest priority one), or null on an ordinary day. */
export function occasionOn(day: string, cal: CalendarSettings): Occasion | null {
  if (!isDay(day)) return null;
  const y = Number(day.slice(0, 4));
  let best: Occasion | null = null;
  for (const o of [...occasionsForYear(y - 1, cal), ...occasionsForYear(y, cal)]) {
    if (o.start <= day && day <= o.end && (!best || o.priority > best.priority)) best = o;
  }
  return best;
}

/** Coming occasions from `day` on, in date order (each as it will show: the parts not covered by a stronger one). */
export function upcoming(day: string, cal: CalendarSettings, count = 8): Occasion[] {
  if (!isDay(day)) return [];
  const y = Number(day.slice(0, 4));
  const all = [y - 1, y, y + 1].flatMap((yr) => occasionsForYear(yr, cal)).filter((o) => o.end >= day);
  return all.sort((a, b) => a.start.localeCompare(b.start) || b.priority - a.priority).slice(0, count);
}
