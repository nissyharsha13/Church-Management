import { db, DEFAULT_CHURCH_ID, getSettings } from "@/lib/db";
import { newId, todayISO, type Sermon } from "./types";
import { nextSample, sampleSermon } from "./samples";

export async function createSermon(partial: Partial<Sermon> = {}): Promise<Sermon> {
  const s = await getSettings();
  const now = Date.now();
  const sermon: Sermon = {
    id: newId(),
    churchId: DEFAULT_CHURCH_ID,
    title: "",
    date: todayISO(),
    serviceName: "Sunday Service",
    speaker: s.defaultSpeaker,
    gist: "",
    status: "draft",
    points: [{ id: newId(), title: "", notes: "" }],
    verses: [],
    media: [],
    primaryTranslation: s.defaultPrimaryTranslation,
    secondaryTranslation: s.defaultSecondaryTranslation,
    createdAt: now,
    updatedAt: now,
    ...partial,
  };
  await db.sermons.add(sermon);
  return sermon;
}

export async function saveSermon(sermon: Sermon): Promise<void> {
  await db.sermons.put({ ...sermon, updatedAt: Date.now() });
}

export async function deleteSermon(id: string): Promise<void> {
  await db.sermons.delete(id);
}

export async function duplicateSermon(id: string): Promise<Sermon | null> {
  const src = await db.sermons.get(id);
  if (!src) return null;
  const pointMap = new Map(src.points.map((p) => [p.id, newId()]));
  return createSermon({
    ...src,
    id: newId(),
    title: `${src.title} (copy)`,
    status: "draft",
    date: todayISO(),
    points: src.points.map((p) => ({ ...p, id: pointMap.get(p.id)! })),
    verses: src.verses.map((v) => ({ ...v, id: newId(), pointId: v.pointId ? pointMap.get(v.pointId) ?? null : null })),
    media: src.media.map((m) => ({ ...m, id: newId(), pointId: m.pointId ? pointMap.get(m.pointId) ?? null : null })),
  });
}

/**
 * Add the next sample sermon that isn't in the library yet (see samples.ts).
 * Returns null when all five are already there. Checked and added in one transaction, so a double
 * click can't add the same sample twice.
 */
export async function createSampleSermon(): Promise<Sermon | null> {
  const settings = await getSettings();
  return db.transaction("rw", db.sermons, async () => {
    const def = nextSample(await db.sermons.toArray());
    if (!def) return null;
    const now = Date.now();
    const sermon: Sermon = {
      id: newId(), churchId: DEFAULT_CHURCH_ID, title: "", date: todayISO(), serviceName: "Sunday Service",
      speaker: settings.pastorName || settings.defaultSpeaker, gist: "", status: "draft", points: [], verses: [], media: [],
      primaryTranslation: settings.defaultPrimaryTranslation, secondaryTranslation: settings.defaultSecondaryTranslation,
      createdAt: now, updatedAt: now,
      ...sampleSermon(def),
    };
    await db.sermons.add(sermon);
    return sermon;
  });
}
