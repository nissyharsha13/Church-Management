import { describe, expect, it } from "vitest";
import { fill, PAGE_KEYS, PAGES, withDefaults } from "./content";
import { formatDate, youTubeId } from "./labels";

const church = { name: "Divine Church", nameTe: "డివైన్ చర్చ్", pastorName: "Ps. Prasanna Kumar", serviceTimes: "Sunday · 10:30 AM", address: "Manikonda" };

describe("website content (D-028)", () => {
  it("every page has starting text for each of its fields", () => {
    for (const k of PAGE_KEYS) for (const f of PAGES[k].fields) expect(PAGES[k].defaults[f.key], `${k}.${f.key}`).toBeDefined();
  });
  it("saved text wins; missing fields fall back to the starting text; unknown fields are dropped", () => {
    const c = withDefaults("home", { heroTitle: { en: "Hello", te: "నమస్తే" }, junk: { en: "x", te: "y" } });
    expect(c.heroTitle).toEqual({ en: "Hello", te: "నమస్తే" });
    expect(c.welcomeTitle).toEqual(PAGES.home.defaults.welcomeTitle);
    expect(c).not.toHaveProperty("junk");
    expect(withDefaults("about", null).story).toEqual({ en: "", te: "" });
  });
  it("fills the church's details, in Telugu with the Telugu name", () => {
    expect(fill("Welcome to {church}, {times}", church, "en")).toBe("Welcome to Divine Church, Sunday · 10:30 AM");
    // A zero-width non-joiner keeps "చర్చ్" + "కు" from merging into a conjunct.
    expect(fill("{church}కు స్వాగతం", church, "te")).toBe("డివైన్ చర్చ్‌కు స్వాగతం");
    expect(fill("{pastor}", { ...church, pastorName: "" }, "en")).toBe("our pastor");
  });
  it("formats dates without depending on the clock or time zone", () => {
    expect(formatDate("2026-11-30")).toEqual({ en: "30 November 2026", te: "30 నవంబర్ 2026" });
    expect(formatDate("2026-12-13T09:00")?.en).toBe("13 December 2026 · 9:00 AM");
    expect(formatDate("2026-12-13T18:30")?.en).toBe("13 December 2026 · 6:30 PM");
    expect(formatDate("")).toBeNull();
  });
  it("finds the YouTube video id", () => {
    expect(youTubeId({ broadcastId: "abcdefghijk" })).toBe("abcdefghijk");
    expect(youTubeId({ url: "https://www.youtube.com/watch?v=abcdefghijk" })).toBe("abcdefghijk");
    expect(youTubeId({ url: "https://youtu.be/abcdefghijk" })).toBe("abcdefghijk");
    expect(youTubeId({ url: "https://example.com" })).toBeNull();
    expect(youTubeId(null)).toBeNull();
  });
});
