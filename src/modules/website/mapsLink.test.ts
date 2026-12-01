import { describe, expect, it } from "vitest";
import { coordinates, fromPageTitle, isGoogleMapsHost, mapsLinks, placeText, readPlace, splitPlace } from "./mapsLink";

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
});
