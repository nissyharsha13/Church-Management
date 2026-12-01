import { describe, expect, it } from "vitest";
import { fill, isBilingual, PAGE_KEYS, PAGES, withDefaults } from "./content";
import { formatDate, noticeDates, youTubeId } from "./labels";

const church = { name: "Divine Church", nameTe: "డివైన్ చర్చ్", pastorName: "Ps. Prasanna Kumar", serviceTimes: "Sunday · 10:30 AM", address: "Manikonda" };

describe("website content (D-028, D-029)", () => {
  it("every page has starting text for each of its fields", () => {
    for (const k of PAGE_KEYS) for (const f of PAGES[k].fields) expect(PAGES[k].defaults[f.key], `${k}.${f.key}`).toBeDefined();
  });
  it("only verses and the About page's bilingual text carry Telugu; starting text has both languages or neither", () => {
    for (const k of PAGE_KEYS) for (const f of PAGES[k].fields) {
      const d = PAGES[k].defaults[f.key];
      if (f.kind === "verse" || f.kind === "verseRef") expect(d.te && d.en, `${k}.${f.key}`).toBeTruthy();
      else if (isBilingual(f.kind)) expect(!!d.te, `${k}.${f.key}`).toBe(!!d.en);
      else expect(d.te, `${k}.${f.key}`).toBe("");
    }
  });
  it("the About page's lists have a Telugu line for every English line", () => {
    for (const key of ["pillars", "beliefs"]) {
      const d = PAGES.about.defaults[key];
      expect(d.te.split("\n").length, key).toBe(d.en.split("\n").length);
    }
  });
  it("saved text wins; missing fields use the starting text; stray Telugu and unknown fields are dropped", () => {
    const c = withDefaults("home", { heroTitle: { en: "Hello", te: "నమస్తే" }, junk: { en: "x", te: "y" } });
    expect(c.heroTitle).toEqual({ en: "Hello", te: "" });
    expect(c.welcomeTitle).toEqual(PAGES.home.defaults.welcomeTitle);
    expect(c).not.toHaveProperty("junk");
    expect(withDefaults("home", { verse: { en: "E", te: "తె" } }).verse).toEqual({ en: "E", te: "తె" });
    expect(withDefaults("about", null).story).toEqual({ en: "", te: "" });
  });
  it("fills the church's details", () => {
    expect(fill("Welcome to {church}, {times}", church)).toBe("Welcome to Divine Church, Sunday · 10:30 AM");
    expect(fill("{pastor}", { ...church, pastorName: "" })).toBe("our pastor");
    expect(fill("{church} హైదరాబాద్", church, "te")).toBe("డివైన్ చర్చ్ హైదరాబాద్");
  });
  it("formats dates without depending on the clock or time zone", () => {
    expect(formatDate("2026-11-30")).toBe("30 November 2026");
    expect(formatDate("2026-12-13T09:00")).toBe("13 December 2026 · 9:00 AM");
    expect(formatDate("2026-12-13T18:30")).toBe("13 December 2026 · 6:30 PM");
    expect(formatDate("")).toBeNull();
  });
  it("shows a notice's dates: one day, or a range with the daily time (D-031)", () => {
    expect(noticeDates({ when: "2026-12-12T19:00", until: "" })).toBe("12 December 2026 · 7:00 PM");
    expect(noticeDates({ when: "2026-12-01T19:30", until: "2026-12-31" })).toBe("1 – 31 December 2026 · 7:30 PM");
    expect(noticeDates({ when: "2026-11-28T19:30", until: "2026-12-31" })).toBe("28 November – 31 December 2026 · 7:30 PM");
    expect(noticeDates({ when: "2026-12-28", until: "2027-01-02" })).toBe("28 December 2026 – 2 January 2027");
    expect(noticeDates({ when: "", until: "2026-12-31" })).toBe("Until 31 December 2026");
  });
  it("finds the YouTube video id", () => {
    expect(youTubeId({ broadcastId: "abcdefghijk" })).toBe("abcdefghijk");
    expect(youTubeId({ url: "https://www.youtube.com/watch?v=abcdefghijk" })).toBe("abcdefghijk");
    expect(youTubeId({ url: "https://youtu.be/abcdefghijk" })).toBe("abcdefghijk");
    expect(youTubeId({ url: "https://example.com" })).toBeNull();
    expect(youTubeId(null)).toBeNull();
  });
});
