import { newId, todayISO, type Sermon, type SermonPoint, type SermonStatus, type VerseCue } from "./types";
import type { VerseRef } from "../../lib/bible/reference";

/**
 * Five sample sermons for trying out and demonstrating the app. "Add sample sermon" adds the next
 * one that isn't there yet (never the same one twice); once all five exist the button is disabled.
 * Dates: the first is today (ready to try at once); the others fall on real Sundays around today, and the
 * Christmas sermon on the coming 25 December — so Today, Upcoming and Past all have something.
 */
export const SAMPLE_COUNT = 5;

interface SampleDef {
  key: string;
  title: string;
  gist: string;
  /** When: today, the Nth Sunday from today (1 = next Sunday, -1 = last Sunday), or the coming Christmas Day */
  when: "today" | "christmas" | { sunday: number };
  serviceName: string;
  points: { title: string; notes: string; minutes: number; verses: VerseRef[] }[];
  general: VerseRef[];
}

const v = (book: string, chapter: number, start: number, end = start): VerseRef => ({ book, chapter, start, end });

export const SAMPLES: SampleDef[] = [
  {
    key: "sample-1",
    title: "తుఫానులో విశ్వాసం — Faith in the Storm",
    gist: "యేసు మన పడవలో ఉన్నప్పుడు తుఫాను మనలను ముంచలేదు. Fear asks 'Don't you care?'; faith rests in who is in the boat.",
    when: "today",
    serviceName: "Sunday Service",
    points: [
      { title: "తుఫాను వస్తుంది — Storms come", notes: "• శిష్యులు యేసు మాట ప్రకారమే బయలుదేరారు, అయినా తుఫాను వచ్చింది\n• Obedience doesn't exempt us from storms\n• Share: a storm in your own life", minutes: 8, verses: [v("MRK", 4, 35, 38)] },
      { title: "యేసు పడవలో ఉన్నాడు — Jesus is in the boat", notes: "• He was asleep — not absent\n• 'Teacher, don't you care?' (Mark 4:38)\n• Isaiah 43:2 — when you pass through the waters", minutes: 12, verses: [v("ISA", 43, 2), v("PSA", 46, 1, 3)] },
      { title: "నెమ్మదించు — Peace, be still", notes: "• His word calms the wind\n• Invitation: hand over your storm today\n• Prayer", minutes: 7, verses: [v("MRK", 4, 39, 41), v("JHN", 14, 27)] },
    ],
    general: [v("PSA", 23, 1, 6)],
  },
  {
    key: "sample-2",
    title: "ప్రార్థన శక్తి — The Power of Prayer",
    gist: "ప్రార్థన దేవునితో సంబంధం, మతాచారం కాదు. Jesus teaches us to pray in secret, simply, and without giving up.",
    when: { sunday: 1 },
    serviceName: "Sunday Service",
    points: [
      { title: "రహస్యంగా ప్రార్థించు — Pray in secret", notes: "• Not to be seen by people\n• Your Father who sees in secret\n• Make a daily quiet place", minutes: 8, verses: [v("MAT", 6, 5, 8)] },
      { title: "ప్రభువు నేర్పిన ప్రార్థన — The pattern Jesus gave", notes: "• Worship first: 'Hallowed be your name'\n• Daily bread, forgiveness, protection\n• Walk through each line together", minutes: 12, verses: [v("MAT", 6, 9, 13), v("PHP", 4, 6, 7)] },
      { title: "విసుగు లేకుండా — Never give up", notes: "• The persistent widow\n• 'Pray without ceasing'\n• Testimony of an answered prayer", minutes: 8, verses: [v("LUK", 18, 1, 8), v("1TH", 5, 16, 18)] },
    ],
    general: [v("JAS", 5, 16)],
  },
  {
    key: "sample-3",
    title: "తప్పిపోయిన కుమారుడు — The Prodigal Son",
    gist: "తండ్రి ప్రేమ మన తప్పుల కంటే గొప్పది. The father runs to meet the son who comes home.",
    when: { sunday: -1 },
    serviceName: "Sunday Service",
    points: [
      { title: "దూర దేశానికి — Far from home", notes: "• Asking for the inheritance\n• Wasted everything\n• When we drift from God", minutes: 8, verses: [v("LUK", 15, 11, 16)] },
      { title: "తనలో తాను ఆలోచించాడు — He came to himself", notes: "• Repentance starts with the truth\n• 'I will arise and go to my father'", minutes: 8, verses: [v("LUK", 15, 17, 19), v("1JN", 1, 9)] },
      { title: "తండ్రి పరుగెత్తి వచ్చాడు — The father ran", notes: "• Robe, ring, sandals, a feast\n• God's welcome is complete\n• Invitation to come home", minutes: 10, verses: [v("LUK", 15, 20, 24), v("ROM", 5, 8)] },
    ],
    general: [v("PSA", 103, 12)],
  },
  {
    key: "sample-4",
    title: "క్రీస్తు జననం — The Birth of Christ",
    gist: "మన కోసం ఒక శిశువు పుట్టాడు — ఇమ్మానుయేలు, దేవుడు మనతో. Good news of great joy for all people.",
    when: "christmas",
    serviceName: "Christmas Service",
    points: [
      { title: "ప్రవచనం నెరవేరింది — Promise kept", notes: "• Isaiah foretold his names\n• Bethlehem, the small town (Micah 5:2)\n• God keeps his word", minutes: 8, verses: [v("ISA", 9, 6, 7), v("MIC", 5, 2)] },
      { title: "గొర్రెల కాపరులకు శుభవార్త — Good news to shepherds", notes: "• The first to hear were ordinary workers\n• 'Do not be afraid'\n• Joy for all people", minutes: 10, verses: [v("LUK", 2, 8, 14)] },
      { title: "ఇమ్మానుయేలు — God with us", notes: "• He will save his people from their sins\n• The Word became flesh\n• Make room for him this Christmas", minutes: 9, verses: [v("MAT", 1, 21, 23), v("JHN", 1, 14)] },
    ],
    general: [v("JHN", 3, 16)],
  },
  {
    key: "sample-5",
    title: "మంచి కాపరి — The Good Shepherd",
    gist: "యేసు తన గొర్రెలను పేరు పెట్టి పిలిచి, వాటి కోసం ప్రాణం పెట్టే మంచి కాపరి. He knows, leads and lays down his life.",
    when: { sunday: -2 },
    serviceName: "Sunday Service",
    points: [
      { title: "ఆయన మనలను ఎరుగును — He knows us", notes: "• Known by name\n• The shepherd and the hired hand", minutes: 8, verses: [v("JHN", 10, 11, 15)] },
      { title: "తప్పిపోయిన వాటిని వెదకుతాడు — He seeks the lost", notes: "• 'I myself will search for my sheep'\n• No one is too far", minutes: 8, verses: [v("EZK", 34, 11, 12), v("LUK", 15, 4, 6)] },
      { title: "ప్రధాన కాపరి — The Chief Shepherd", notes: "• Leaders serve under him\n• A crown that never fades", minutes: 7, verses: [v("1PE", 5, 2, 4)] },
    ],
    general: [v("PSA", 23, 1, 6)],
  },
];

/** Which samples are already in the library (a sample made before keys existed is matched by its title). */
export function samplesPresent(sermons: Pick<Sermon, "sampleKey" | "title">[]): Set<string> {
  const have = new Set<string>();
  for (const s of sermons) {
    if (s.sampleKey) have.add(s.sampleKey);
    else { const m = SAMPLES.find((d) => d.title === s.title); if (m) have.add(m.key); }
  }
  return have;
}

/** The next sample that isn't in the library yet, or null when all five are there. */
export function nextSample(sermons: Pick<Sermon, "sampleKey" | "title">[]): SampleDef | null {
  const have = samplesPresent(sermons);
  return SAMPLES.find((d) => !have.has(d.key)) ?? null;
}

/** The date a sample falls on, from today (local time). */
export function sampleDate(d: SampleDef, today = new Date()): string {
  const day = new Date(today.getFullYear(), today.getMonth(), today.getDate());
  if (d.when === "today") return todayISO(day);
  if (d.when === "christmas") {
    const year = day > new Date(day.getFullYear(), 11, 25) ? day.getFullYear() + 1 : day.getFullYear();
    return todayISO(new Date(year, 11, 25));
  }
  const n = d.when.sunday;
  const dow = day.getDay(); // 0 = Sunday
  // Next Sunday is never today; last Sunday is never today either.
  const first = n > 0 ? 7 - dow : -(dow || 7);
  const offset = first + (n > 0 ? n - 1 : n + 1) * 7;
  return todayISO(new Date(day.getFullYear(), day.getMonth(), day.getDate() + offset));
}

/** The sermon fields for a sample, dated from today. */
export function sampleSermon(d: SampleDef, today = new Date()): Partial<Sermon> {
  const date = sampleDate(d, today);
  const todayStr = todayISO(new Date(today.getFullYear(), today.getMonth(), today.getDate()));
  const status: SermonStatus = date < todayStr ? "delivered" : date === todayStr ? "ready" : "draft";
  const points: SermonPoint[] = [];
  const verses: VerseCue[] = [];
  for (const p of d.points) {
    const id = newId();
    points.push({ id, title: p.title, notes: p.notes, minutes: p.minutes });
    for (const ref of p.verses) verses.push({ id: newId(), pointId: id, ref });
  }
  for (const ref of d.general) verses.push({ id: newId(), pointId: null, ref });
  return { title: d.title, gist: d.gist, date, serviceName: d.serviceName, status, points, verses, sampleKey: d.key };
}
