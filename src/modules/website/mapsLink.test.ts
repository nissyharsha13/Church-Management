import { describe, expect, it } from "vitest";
import { cidLink, coordinates, fromPageTitle, isGoogleMapsHost, mapsLinks, parseEmbed, placeText, readPlace, splitPlace } from "./mapsLink";

const LONG = "https://www.google.com/maps/place/Skyvue+Banquet+Hall,+5th+Floor,+DNS+Business+Hub,+Manikonda,+Hyderabad,+Telangana+500089/@17.4012345,78.3812345,17z/data=!3m1!4b1!4m6!3m5!1s0x0:0x0!8m2!3d17.4011111!4d78.3822222!16s";

describe("Google Maps links (D-031)", () => {
  it("only accepts Google Maps addresses", () => {
    expect(isGoogleMapsHost("https://maps.app.goo.gl/AbCdEf")).toBe(true);
    expect(isGoogleMapsHost("https://www.google.com/maps/place/x")).toBe(true);
    expect(isGoogleMapsHost("https://maps.google.co.in/?q=x")).toBe(true);
    expect(isGoogleMapsHost("http://maps.app.goo.gl/x")).toBe(false);
    expect(isGoogleMapsHost("https://evil.example.com/maps")).toBe(false);
    expect(isGoogleMapsHost("https://google.com.evil.io/")).toBe(false);
    expect(isGoogleMapsHost("https://maps.google.com.evil.io/")).toBe(false);
    expect(isGoogleMapsHost("https://www.google.co.in/maps/place/x")).toBe(true);
    expect(isGoogleMapsHost("not a link")).toBe(false);
  });
  it("takes the place's own pin over the map's centre", () => {
    expect(coordinates(LONG)).toEqual({ lat: 17.4011111, lng: 78.3822222 });
    expect(coordinates("https://www.google.com/maps/@17.5,78.4,15z")).toEqual({ lat: 17.5, lng: 78.4 });
    expect(coordinates("https://maps.google.com/?q=17.25,78.5")).toEqual({ lat: 17.25, lng: 78.5 });
    expect(coordinates("https://maps.google.com/?q=Skyvue")).toBeNull();
  });
  it("reads the name and address from the link", () => {
    expect(placeText(LONG)).toBe("Skyvue Banquet Hall, 5th Floor, DNS Business Hub, Manikonda, Hyderabad, Telangana 500089");
    expect(splitPlace(placeText(LONG))).toEqual({ name: "Skyvue Banquet Hall", address: "5th Floor, DNS Business Hub, Manikonda, Hyderabad, Telangana 500089" });
    expect(placeText("https://maps.google.com/?q=HR+Convention+Hall")).toBe("HR Convention Hall");
  });
  it("prefers the place page's title when the page could be read", () => {
    expect(fromPageTitle('<meta content="HR Convention Hall · 113, Neknampur Rd, Puppalguda" property="og:title">'))
      .toEqual({ name: "HR Convention Hall", address: "113, Neknampur Rd, Puppalguda" });
    expect(fromPageTitle('<meta property="og:title" content="Google Maps">')).toBeNull();
    const p = readPlace("https://maps.app.goo.gl/x", LONG, '<meta property="og:title" content="Skyvue · 5th Floor, DNS Business Hub">');
    expect(p).toEqual({ url: "https://maps.app.goo.gl/x", name: "Skyvue", address: "5th Floor, DNS Business Hub", lat: 17.4011111, lng: 78.3822222 });
  });
  it("builds open, directions and map links on the pin", () => {
    const l = mapsLinks({ lat: 17.4, lng: 78.38, query: "ignored" });
    expect(l.directions).toBe("https://www.google.com/maps/dir/?api=1&destination=17.4%2C78.38");
    expect(l.embed).toContain("q=17.4%2C78.38");
    expect(mapsLinks({ query: "Manikonda" }).open).toBe("https://www.google.com/maps/search/?api=1&query=Manikonda");
  });
  it("reads Google Maps' embed code: the place, its position and its listing", () => {
    const code = '<iframe src="https://www.google.com/maps/embed?pb=!1m18!1m12!1m3!1d15228.893008535673!2d78.3463845871582!3d17.40107050000002!2m3!1f0!2f0!3f0!3m2!1i1024!2i768!4f13.1!3m3!1m2!1s0x3bcb95004ffd8549%3A0xc68b9e5b5d70d159!2sThe%20Skyvue%20Restaurant%20%26%20Banquet%20Hall!5e0!3m2!1sen!2sin!4v1796166631321!5m2!1sen!2sin" width="600" height="450" style="border:0;" allowfullscreen="" loading="lazy"></iframe>';
    const e = parseEmbed(code)!;
    expect(e.name).toBe("The Skyvue Restaurant & Banquet Hall");
    expect(e.lat).toBeCloseTo(17.4010705, 6);
    expect(e.lng).toBeCloseTo(78.3463845, 6);
    expect(e.cid).toBe(BigInt("0xc68b9e5b5d70d159").toString());
    expect(e.src.startsWith("https://www.google.com/maps/embed?pb=")).toBe(true);
    expect(cidLink(e.cid)).toBe(`https://maps.google.com/?cid=${e.cid}`);
    expect(parseEmbed(e.src)?.name).toBe(e.name);
    expect(parseEmbed('<iframe src="https://evil.example.com/maps/embed?pb=x"></iframe>')).toBeNull();
    expect(parseEmbed("https://www.google.com/maps/place/x")).toBeNull();
  });
  it("opens the church's own listing: the share link, else the CID; the map is the church's embed", () => {
    const embed = "https://www.google.com/maps/embed?pb=!1m18!2d78.34!3d17.40!1s0x3bcb95004ffd8549%3A0xc68b9e5b5d70d159!2sSkyvue";
    const share = mapsLinks({ lat: 17.4, lng: 78.34, query: "x", link: "https://maps.app.goo.gl/1txcYMvkjRoX6D4H8", cid: "123", embed });
    expect(share.open).toBe("https://maps.app.goo.gl/1txcYMvkjRoX6D4H8");
    expect(share.embed.startsWith("https://www.google.com/maps/embed?pb=")).toBe(true);
    expect(share.directions).toBe("https://www.google.com/maps/dir/?api=1&destination=17.4%2C78.34");
    expect(mapsLinks({ query: "x", link: "https://evil.example.com/", cid: "123" }).open).toBe("https://maps.google.com/?cid=123");
    expect(mapsLinks({ query: "x", embed: "https://evil.example.com/maps/embed" }).embed).toContain("output=embed");
  });
});
