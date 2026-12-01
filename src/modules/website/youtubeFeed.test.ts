import { describe, expect, it } from "vitest";
import { churchTime, classify, formatDuration, formatViews, isoDuration, liveNow, pastSermons, pickShorts, type ApiVideo, type YtVideo } from "./youtubeFeed";

const NOW = Date.parse("2026-12-06T06:00:00Z");
const api = (id: string, extra: Partial<ApiVideo> = {}, duration = "PT45M", views = "10"): ApiVideo => ({
  id, snippet: { title: `T ${id}`, publishedAt: "2026-11-30T05:00:00Z", liveBroadcastContent: "none", thumbnails: { high: { url: `https://i.ytimg.com/vi/${id}/hq.jpg` } } },
  contentDetails: { duration }, statistics: { viewCount: views }, status: { privacyStatus: "public" }, ...extra,
});

describe("YouTube feed (D-030)", () => {
  it("reads durations", () => {
    expect(isoDuration("PT1H2M3S")).toBe(3723);
    expect(isoDuration("PT59S")).toBe(59);
    expect(isoDuration("P0D")).toBe(0);
    expect(isoDuration(undefined)).toBe(0);
  });
  it("sorts videos into live, upcoming, recorded streams, Shorts and other videos", () => {
    expect(classify(api("a", { snippet: { title: "Live", liveBroadcastContent: "live" }, liveStreamingDetails: { actualStartTime: "2026-12-06T05:00:00Z" } }), NOW)?.kind).toBe("live");
    expect(classify(api("b", { snippet: { title: "Next", liveBroadcastContent: "upcoming" }, liveStreamingDetails: { scheduledStartTime: "2026-12-07T05:00:00Z" } }), NOW)?.kind).toBe("upcoming");
    expect(classify(api("c", { liveStreamingDetails: { actualStartTime: "2026-11-30T05:00:00Z", actualEndTime: "2026-11-30T07:00:00Z" } }, "PT2H"), NOW)?.kind).toBe("stream");
    expect(classify(api("d", {}, "PT58S"), NOW)?.kind).toBe("short");
    expect(classify(api("e", {}, "PT12M"), NOW)?.kind).toBe("video");
  });
  it("leaves out private videos and scheduled streams that never started", () => {
    expect(classify(api("p", { status: { privacyStatus: "unlisted" } }), NOW)).toBeNull();
    expect(classify(api("old", { snippet: { title: "x", liveBroadcastContent: "upcoming" }, liveStreamingDetails: { scheduledStartTime: "2026-12-01T05:00:00Z" } }), NOW)).toBeNull();
  });
  it("picks Shorts by date or views, or none", () => {
    const vids = ["s1:5", "s2:50", "s3:20"].map((x) => classify(api(x.split(":")[0], {}, "PT30S", x.split(":")[1]), NOW)!) as YtVideo[];
    expect(pickShorts(vids, "latest", 2).map((v) => v.id)).toEqual(["s1", "s2"]);
    expect(pickShorts(vids, "popular", 2).map((v) => v.id)).toEqual(["s2", "s3"]);
    expect(pickShorts(vids, "off", 6)).toEqual([]);
  });
  it("past sermons are the recorded streams; the live page prefers live, then the next scheduled", () => {
    const stream = classify(api("c", { liveStreamingDetails: { actualStartTime: "2026-11-30T05:00:00Z", actualEndTime: "x" } }), NOW)!;
    const video = classify(api("e", {}, "PT12M"), NOW)!;
    expect(pastSermons([video, stream]).map((v) => v.id)).toEqual(["c"]);
    expect(pastSermons([video]).map((v) => v.id)).toEqual(["e"]);
    const up1 = classify(api("u1", { snippet: { title: "", liveBroadcastContent: "upcoming" }, liveStreamingDetails: { scheduledStartTime: "2026-12-13T05:00:00Z" } }), NOW)!;
    const up2 = classify(api("u2", { snippet: { title: "", liveBroadcastContent: "upcoming" }, liveStreamingDetails: { scheduledStartTime: "2026-12-07T05:00:00Z" } }), NOW)!;
    expect(liveNow([up1, up2])?.id).toBe("u2");
    const live = classify(api("l", { snippet: { title: "", liveBroadcastContent: "live" } }), NOW)!;
    expect(liveNow([up2, live])?.id).toBe("l");
    expect(liveNow([stream])).toBeNull();
  });
  it("formats durations, views and the church's local day and time", () => {
    expect(formatDuration(3723)).toBe("1:02:03");
    expect(formatDuration(245)).toBe("4:05");
    expect(formatViews(1234)).toBe("1.2K views");
    expect(formatViews(1)).toBe("1 view");
    expect(churchTime("2026-12-06T05:02:00Z")).toEqual({ day: "Sunday, 6 December 2026", time: "10:32 AM" });
    expect(churchTime("")).toBeNull();
  });
});
