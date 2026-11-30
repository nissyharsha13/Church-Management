import { describe, expect, it } from "vitest";
import { BOOK_BY_ID, chapterCount, verseCount } from "../../lib/bible/canon";
import { nextSample, sampleSermon, SAMPLE_COUNT, SAMPLES } from "./samples";

describe("sample sermons", () => {
  it("there are five, all different", () => {
    expect(SAMPLES).toHaveLength(SAMPLE_COUNT);
    expect(new Set(SAMPLES.map((s) => s.key)).size).toBe(5);
    expect(new Set(SAMPLES.map((s) => s.title)).size).toBe(5);
  });

  it("every verse exists in the Bible", () => {
    for (const s of SAMPLES) {
      for (const ref of [...s.points.flatMap((p) => p.verses), ...s.general]) {
        expect(BOOK_BY_ID[ref.book], `${s.key} ${ref.book}`).toBeTruthy();
        expect(ref.chapter).toBeLessThanOrEqual(chapterCount(ref.book));
        expect(ref.end).toBeLessThanOrEqual(verseCount(ref.book, ref.chapter));
        expect(ref.start).toBeLessThanOrEqual(ref.end);
      }
    }
  });

  it("adds the next missing one, never a repeat; none after five", () => {
    const lib: { sampleKey?: string; title: string }[] = [];
    const added: string[] = [];
    for (let i = 0; i < 5; i++) {
      const d = nextSample(lib)!;
      added.push(d.key);
      lib.push({ sampleKey: d.key, title: d.title });
    }
    expect(new Set(added).size).toBe(5);
    expect(nextSample(lib)).toBeNull();
    // Deleting one makes exactly that one available again.
    expect(nextSample(lib.filter((s) => s.sampleKey !== "sample-3"))!.key).toBe("sample-3");
  });

  it("an older sample without a key counts by its title", () => {
    expect(nextSample([{ title: SAMPLES[0].title }])!.key).toBe("sample-2");
  });

  it("dates: the first today, the others on real Sundays, Christmas on 25 Dec", () => {
    const monday = new Date(2026, 10, 30); // Mon 30 Nov 2026
    const at = (k: string, d: Date) => sampleSermon(SAMPLES.find((x) => x.key === k)!, d);
    expect(at("sample-1", monday)).toMatchObject({ date: "2026-11-30", status: "ready" });
    expect(at("sample-2", monday)).toMatchObject({ date: "2026-12-06", status: "draft" }); // next Sunday
    expect(at("sample-3", monday)).toMatchObject({ date: "2026-11-29", status: "delivered" }); // last Sunday
    expect(at("sample-5", monday)).toMatchObject({ date: "2026-11-22", status: "delivered" });
    expect(at("sample-4", monday)).toMatchObject({ date: "2026-12-25", status: "draft" });
    // On a Sunday: "next Sunday" is a week later, "last Sunday" a week earlier.
    const sunday = new Date(2026, 11, 6);
    expect(at("sample-2", sunday).date).toBe("2026-12-13");
    expect(at("sample-3", sunday).date).toBe("2026-11-29");
    // After Christmas: the next one.
    expect(at("sample-4", new Date(2026, 11, 28)).date).toBe("2027-12-25");
    for (const d of SAMPLES.filter((x) => typeof x.when === "object")) {
      expect(new Date(`${sampleSermon(d, monday).date}T12:00:00`).getDay()).toBe(0);
    }
    const s2 = at("sample-2", monday);
    expect(s2.verses!.every((x) => x.pointId === null || s2.points!.some((p) => p.id === x.pointId))).toBe(true);
  });
});
