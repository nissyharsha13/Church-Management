import { describe, expect, it } from "vitest";
import { adventSunday, communionDay, DEFAULT_CALENDAR, easter, nthSunday, occasionOn, passover, upcoming, withCalendarDefaults, type CalendarSettings } from "./calendar";
import { activeTheme, greeting, isLightColour, THEMES, withThemeDefaults } from "./themes";

const cal = (patch: Partial<CalendarSettings> = {}): CalendarSettings => withCalendarDefaults({ ...DEFAULT_CALENDAR, ...patch });

describe("church calendar (D-034)", () => {
  it("works out Easter", () => {
    expect([2024, 2025, 2026, 2027, 2028, 2035].map(easter)).toEqual(["2024-03-31", "2025-04-20", "2026-04-05", "2027-03-28", "2028-04-16", "2035-03-25"]);
  });
  it("works out Passover (15 Nisan)", () => {
    expect([2023, 2024, 2025, 2026, 2027, 2028, 2029, 2030, 2031, 2035].map(passover)).toEqual([
      "2023-04-06", "2024-04-23", "2025-04-13", "2026-04-02", "2027-04-22", "2028-04-11", "2029-03-31", "2030-04-18", "2031-04-08", "2035-04-24",
    ]);
  });
  it("finds Advent Sunday and Sundays of the month", () => {
    expect([2025, 2026, 2027, 2028].map(adventSunday)).toEqual(["2025-11-30", "2026-11-29", "2027-11-28", "2028-12-03"]);
    expect(nthSunday(2027, 1, 1)).toBe("2027-01-03");
    expect(nthSunday(2027, 1, 2)).toBe("2027-01-10");
    expect(nthSunday(2027, 1, 5)).toBe("2027-01-31");
  });
  it("Holy Week and Easter days in order of importance", () => {
    const c = cal();
    expect(occasionOn("2027-03-21", c)?.id).toBe("palm");
    expect(occasionOn("2027-03-23", c)?.id).toBe("holyWeek");
    expect(occasionOn("2027-03-25", c)?.id).toBe("maundy");
    expect(occasionOn("2027-03-26", c)?.id).toBe("goodFriday");
    expect(occasionOn("2027-03-27", c)?.id).toBe("goodFriday");
    expect(occasionOn("2027-03-28", c)?.id).toBe("easterDay");
    expect(occasionOn("2027-03-30", c)?.id).toBe("easterWeek");
    expect(occasionOn("2027-02-10", c)?.id).toBe("ashWednesday");
    expect(occasionOn("2027-03-10", c)?.id).toBe("lent");
    expect(occasionOn("2027-05-06", c)?.id).toBe("ascension");
    expect(occasionOn("2027-05-16", c)?.id).toBe("pentecost");
  });
  it("Passover shows when it falls outside Holy Week's main days", () => {
    expect(occasionOn("2027-04-23", cal())?.id).toBe("passover");
    // 2026: Passover 2–9 April overlaps Holy Week; Maundy Thursday, Good Friday and Easter Day win, Passover the rest.
    expect(occasionOn("2026-04-02", cal())?.id).toBe("maundy");
    expect(occasionOn("2026-04-01", cal())?.id).toBe("holyWeek");
    expect(occasionOn("2026-04-07", cal())?.id).toBe("passover");
  });
  it("Christmas from 1 December by default, with the special days on top", () => {
    const c = cal();
    expect(occasionOn("2026-11-29", c)?.id).toBe("advent");
    expect(occasionOn("2026-12-15", c)?.id).toBe("christmas");
    expect(occasionOn("2026-12-25", c)?.id).toBe("christmasDay");
    expect(occasionOn("2026-12-31", c)?.id).toBe("watchNight");
    expect(occasionOn("2027-01-01", c)?.id).toBe("newYear");
    expect(occasionOn("2027-01-05", c)?.id).toBe("christmas");
    expect(occasionOn("2027-01-06", c)?.id).toBe("epiphany");
    expect(occasionOn("2027-01-07", c)).toBeNull();
  });
  it("Christmas from Christmas Eve keeps Advent until then; from Advent Sunday skips Advent", () => {
    expect(occasionOn("2026-12-15", cal({ christmasFrom: "eve" }))?.id).toBe("advent");
    expect(occasionOn("2026-12-23", cal({ christmasFrom: "eve" }))?.id).toBe("advent");
    expect(occasionOn("2026-11-29", cal({ christmasFrom: "advent" }))?.id).toBe("christmas");
  });
  it("Holy Communion on the chosen Sunday, with changes for a month", () => {
    const c = cal({ communion: { week: 2, overrides: { "2027-02": "2027-02-21", "2027-03": "" } } });
    expect(communionDay(2027, 1, c.communion)).toBe("2027-01-10");
    expect(communionDay(2027, 2, c.communion)).toBe("2027-02-21");
    expect(communionDay(2027, 3, c.communion)).toBe("");
    expect(occasionOn("2027-01-10", c)?.id).toBe("communion");
    expect(occasionOn("2027-02-14", c)?.id).toBe("lent");
    expect(occasionOn("2027-02-21", c)?.id).toBe("communion");
    // A change outside its month is ignored (no Communion that month).
    expect(communionDay(2027, 4, { week: 1, overrides: { "2027-04": "2027-05-02" } })).toBe("");
    // The default: the first Sunday.
    expect(occasionOn("2027-02-07", cal())?.id).toBe("communion");
    // Communion beats a season, not a festival day.
    expect(occasionOn("2027-03-07", cal())?.id).toBe("communion");
  });
  it("Harvest Festival and the church anniversary", () => {
    const c = cal({ harvest: { date: "2027-11-14", days: 2, yearly: false }, founded: "2015-08-09" });
    expect(occasionOn("2027-11-14", c)?.id).toBe("harvest");
    expect(occasionOn("2027-11-15", c)?.id).toBe("harvest");
    expect(occasionOn("2028-11-14", c)).toBeNull();
    expect(occasionOn("2028-11-14", cal({ harvest: { date: "2027-11-14", days: 1, yearly: true } }))?.id).toBe("harvest");
    const a = occasionOn("2027-08-09", c);
    expect(a?.id).toBe("anniversary");
    expect(greeting(a!).en).toBe("Celebrating 12 years of God's faithfulness");
  });
  it("festivals switched off are left out", () => {
    expect(occasionOn("2026-12-15", cal({ off: ["christmas"] }))?.id).toBeUndefined();
    expect(occasionOn("2027-03-28", cal({ off: ["easter"] }))).toBeNull();
  });
  it("lists what is coming in date order", () => {
    const list = upcoming("2026-12-16", cal(), 4).map((o) => o.id);
    expect(list).toEqual(["christmas", "christmasDay", "watchNight", "newYear"]);
  });
});

describe("active theme (D-034)", () => {
  it("defaults: festivals on, classic otherwise", () => {
    expect(activeTheme(undefined, "website", "2026-12-15").theme.id).toBe("christmas");
    expect(activeTheme(undefined, "website", "2027-06-15").theme.id).toBe("classic");
    expect(activeTheme(undefined, "app", "2027-06-15").occasion).toBeNull();
  });
  it("everyday theme and festivals off", () => {
    const s = { website: { base: "royal" as const, festivals: false, pin: "" as const, pinUntil: "" } };
    expect(activeTheme(s, "website", "2026-12-25").theme.id).toBe("royal");
  });
  it("a fixed theme until a day, then automatic again", () => {
    const s = { website: { base: "classic" as const, festivals: true, pin: "easter" as const, pinUntil: "2027-06-20" } };
    const on = activeTheme(s, "website", "2027-06-15");
    expect(on.theme.id).toBe("easter");
    expect(on.pinned).toBe(true);
    expect(on.occasion?.id).toBe("easterDay");
    expect(activeTheme(s, "website", "2027-06-21").theme.id).toBe("classic");
  });
  it("together or separately", () => {
    const s = { together: false, website: { base: "teal" as const, festivals: false, pin: "" as const, pinUntil: "" }, app: { base: "olive" as const, festivals: false, pin: "" as const, pinUntil: "" } };
    expect(activeTheme(s, "website", "2027-06-15").theme.id).toBe("teal");
    expect(activeTheme(s, "app", "2027-06-15").theme.id).toBe("olive");
    expect(activeTheme({ ...s, together: true }, "app", "2027-06-15").theme.id).toBe("teal");
  });
  it("cleans up stored settings", () => {
    const s = withThemeDefaults({ website: { base: "nope", festivals: true, pin: "bad", pinUntil: "" } as never, calendar: { off: ["easter", "x"] } as never });
    expect(s.website.base).toBe("classic");
    expect(s.website.pin).toBe("");
    expect(s.calendar.off).toEqual(["easter"]);
    expect(s.calendar.communion.week).toBe(1);
  });
});

describe("greeting strip tone", () => {
  it("shows light festival colours with dark text and deep ones with white", () => {
    expect(isLightColour(THEMES.easter.site.mark)).toBe(true);
    expect(isLightColour(THEMES.epiphany.site.mark)).toBe(true);
    expect(isLightColour(THEMES.christmas.site.mark)).toBe(false);
    expect(isLightColour(THEMES.goodFriday.site.mark)).toBe(false);
    expect(isLightColour("#ffffff")).toBe(true);
    expect(isLightColour("#000000")).toBe(false);
    expect(isLightColour("nonsense")).toBe(false);
  });
});
