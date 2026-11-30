import { describe, expect, it } from "vitest";
import { initials, normalizeMobile } from "./profile";

describe("initials", () => {
  it("takes the first letters of the first and last words, in capitals", () => {
    expect(initials("john k. david")).toBe("JD");
    expect(initials("Pastor John")).toBe("PJ");
    expect(initials("Priya")).toBe("P");
    expect(initials("  ")).toBe("?");
  });
  it("keeps a Telugu letter whole (with its vowel sign)", () => {
    expect(initials("కిరణ్ కుమార్")).toBe("కికు");
  });
  it("falls back to the email", () => {
    expect(initials("", "nissy.h@example.com")).toBe("N");
  });
});

describe("normalizeMobile", () => {
  it("reads Indian numbers with or without +91 / 0", () => {
    expect(normalizeMobile("98765 43210")).toBe("+919876543210");
    expect(normalizeMobile("09876543210")).toBe("+919876543210");
    expect(normalizeMobile("+91 98765-43210")).toBe("+919876543210");
    expect(normalizeMobile("919876543210")).toBe("+919876543210");
  });
  it("accepts other countries with a country code", () => {
    expect(normalizeMobile("+1 415 555 0100")).toBe("+14155550100");
  });
  it("empty is allowed (no number); junk is not", () => {
    expect(normalizeMobile("")).toBe("");
    expect(normalizeMobile("12345")).toBeNull();
    expect(normalizeMobile("+12")).toBeNull();
  });
});
