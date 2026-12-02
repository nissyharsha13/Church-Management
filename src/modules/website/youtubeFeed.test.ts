import { describe, expect, it } from "vitest";
import { applyShortLimit, channelRef, churchTime, classify, fillSlots, formatDuration, formatViews, isoDuration, joinPins, liveNow, mergeVideos, parsePins, pastSermons, pickShorts, videoIdFrom, youtubeConfig, type ApiVideo, type YtVideo } from "./youtubeFeed";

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

describe("YouTube on the website: channels, Shorts and fixed slots (D-033)", () => {
  const v = (id: string, kind: YtVideo["kind"], durationSec = 60, publishedAt = "2026-11-30T05:00:00Z", channelId = "UCa"): YtVideo => ({
    id, title: id, description: "", publishedAt, startedAt: "", scheduledAt: "", thumbnail: "", durationSec, views: 0, kind, channelId, channelTitle: channelId,
  });

  it("counts videos up to 5 minutes as Shorts by default, and follows the church's limit", () => {
    expect(classify(api("aaaaaaaaaa1", {}, "PT4M30S"), NOW)?.kind).toBe("short");
    expect(classify(api("aaaaaaaaaa2", {}, "PT5M1S"), NOW)?.kind).toBe("video");
    const list = [v("a", "short", 240), v("b", "video", 400), v("c", "stream", 120)];
    expect(applyShortLimit(list, 180).map((x) => x.kind)).toEqual(["video", "video", "stream"]);
    expect(applyShortLimit(list, 600).map((x) => x.kind)).toEqual(["short", "short", "stream"]);
  });

  it("reads channels as typed: @handle, links and ids", () => {
    expect(channelRef("@PrasannaKumarDivine")).toEqual({ handle: "@PrasannaKumarDivine" });
    expect(channelRef("https://www.youtube.com/@PrasannaKumarDivine/shorts")).toEqual({ handle: "@PrasannaKumarDivine" });
    expect(channelRef("youtube.com/channel/UCLT86xjoQMWscMClE3k2ChQ")).toEqual({ id: "UCLT86xjoQMWscMClE3k2ChQ" });
    expect(channelRef("UCLT86xjoQMWscMClE3k2ChQ")).toEqual({ id: "UCLT86xjoQMWscMClE3k2ChQ" });
    expect(channelRef("https://evil.example.com/@x")).toBeNull();
    expect(channelRef("")).toBeNull();
  });

  it("reads a video id from any YouTube link", () => {
    expect(videoIdFrom("https://www.youtube.com/shorts/AbCdEfGhIj0")).toBe("AbCdEfGhIj0");
    expect(videoIdFrom("https://youtu.be/AbCdEfGhIj0?si=x")).toBe("AbCdEfGhIj0");
    expect(videoIdFrom("https://www.youtube.com/watch?app=desktop&v=AbCdEfGhIj0")).toBe("AbCdEfGhIj0");
    expect(videoIdFrom("https://www.youtube.com/live/AbCdEfGhIj0")).toBe("AbCdEfGhIj0");
    expect(videoIdFrom("https://example.com/watch?v=AbCdEfGhIj0")).toBeNull();
  });

  it("merges channels newest first, each video once", () => {
    const m = mergeVideos([[v("a", "short", 60, "2026-11-01"), v("b", "short", 60, "2026-11-03")], [v("b", "short", 60, "2026-11-03", "UCb"), v("c", "short", 60, "2026-11-02", "UCb")], null]);
    expect(m.map((x) => x.id)).toEqual(["b", "c", "a"]);
  });

  it("keeps fixed slots and fills the others with the next Shorts", () => {
    const dyn = ["a", "b", "c", "d", "e"].map((id) => v(id, "short"));
    const pinned = new Map([["c", dyn[2]], ["zzzzzzzzzzz", v("zzzzzzzzzzz", "short")]]);
    expect(fillSlots(dyn, ["", "zzzzzzzzzzz", "", "c"], 4, pinned).map((x) => x.id)).toEqual(["a", "zzzzzzzzzzz", "b", "c"]);
    // A fixed video YouTube no longer has falls back to automatic.
    expect(fillSlots(dyn, ["gone0000000"], 2, pinned).map((x) => x.id)).toEqual(["a", "b"]);
    expect(fillSlots(dyn, [], 3, pinned).map((x) => x.id)).toEqual(["a", "b", "c"]);
  });

  it("reads the settings, with safe defaults", () => {
    const fields: Record<string, string> = { youtube: " @Main ", shortsChannels: "@One\nhttps://www.youtube.com/@Two\n", shortsCount: "8", shortMaxMinutes: "3", shortsRefresh: "120", featuredPin: "https://youtu.be/AbCdEfGhIj0", shortsPins: ",AbCdEfGhIj1,,bad" };
    const c = youtubeConfig((k) => fields[k] ?? "");
    expect(c).toMatchObject({ main: "@Main", shortsChannels: ["@One", "https://www.youtube.com/@Two"], shortsCount: 8, shortMaxSec: 180, shortsRefreshSec: 7200, featuredPin: "AbCdEfGhIj0", shortsPins: ["", "AbCdEfGhIj1", "", ""] });
    const d = youtubeConfig(() => "");
    expect(d).toMatchObject({ shortsMode: "latest", shortsCount: 6, shortMaxSec: 300, shortsRefreshSec: 3600, featuredPin: "", shortsChannels: [] });
    expect(youtubeConfig((k) => (k === "shortsRefresh" ? "1" : "")).shortsRefreshSec).toBe(3600);
    expect(joinPins(["", "x", "", ""])).toBe(",x");
    expect(parsePins(",AbCdEfGhIj1")).toEqual(["", "AbCdEfGhIj1"]);
  });
});
