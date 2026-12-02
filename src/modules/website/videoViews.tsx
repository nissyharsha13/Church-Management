import Link from "next/link";
import { ArrowUpRight, PlayCircle, Radio } from "lucide-react";
import { formatReference } from "@/lib/bible/reference";
import { AutoRefresh } from "./client";
import { L } from "./labels";
import type { SiteData, SiteSermon } from "./types";
import { channelUrl, PageHero, Paras, ui } from "./ui";
import { SectionHead, SermonCard, type ViewProps } from "./views";
import { churchTime, formatDuration, formatViews, liveNow, pastSermons, type YtVideo } from "./youtubeFeed";

/*
 * The church's YouTube channel on the website (D-030). Videos open on YouTube; the details of a sermon the
 * team planned in the app (speaker, verses, summary) are added when its broadcast matches.
 */

const watch = (v: YtVideo) => (v.kind === "short" ? `https://www.youtube.com/shorts/${v.id}` : `https://www.youtube.com/watch?v=${v.id}`);
const embed = (id: string) => `https://www.youtube-nocookie.com/embed/${id}?rel=0`;
const iframeAllow = "accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share";

/** The sermon planned in the app for this broadcast, if any. */
export function sermonFor(site: SiteData, v: YtVideo): SiteSermon | undefined {
  return (site.streamed ?? []).find((s) => s.youtube?.broadcastId === v.id) ?? site.sermons.find((s) => s.youtube?.broadcastId === v.id);
}

function when(v: YtVideo) {
  return churchTime(v.startedAt || v.scheduledAt || v.publishedAt);
}

function Verses({ s }: { s: SiteSermon }) {
  const refs = s.verses.filter(Boolean);
  if (!refs.length) return null;
  return (
    <ul className="flex flex-wrap gap-2">
      {refs.map((r, i) => (
        <li key={i} className="rounded-full border border-navy-100 bg-ivory px-4 py-1.5 text-sm">
          <span lang="te" className="text-navy-950">{formatReference(r, "te")}</span>
          <span className="ml-2 text-navy-500">{formatReference(r, "en")}</span>
        </li>
      ))}
    </ul>
  );
}

/** Big card: the live stream, the next one, or the latest sermon (Home). */
export function FeaturedVideo({ site, v }: { site: SiteData; v: YtVideo }) {
  const s = sermonFor(site, v);
  const w = when(v);
  return (
    <a href={v.kind === "live" || v.kind === "upcoming" ? "/live" : watch(v)} {...(v.kind === "live" || v.kind === "upcoming" ? {} : { target: "_blank", rel: "noopener" })}
      className={`${ui.card} group mt-10 grid grid-cols-1 overflow-hidden transition-shadow hover:shadow-lg md:grid-cols-[3fr_2fr]`} data-testid="site-featured">
      <div className="relative">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={v.thumbnail} alt="" className="aspect-video h-full w-full object-cover" />
        {v.kind === "live" && <span className="absolute left-4 top-4 inline-flex items-center gap-1.5 rounded-full bg-red-600 px-3 py-1 text-xs font-bold uppercase tracking-wide text-white"><Radio className="h-3.5 w-3.5" />{L.liveNow}</span>}
        {v.durationSec > 0 && v.kind !== "live" && <span className="absolute bottom-3 right-3 rounded bg-navy-950/85 px-2 py-0.5 text-xs font-semibold text-white">{formatDuration(v.durationSec)}</span>}
      </div>
      <div className="flex flex-col justify-center p-8">
        {w && <p className="text-xs font-semibold uppercase tracking-[0.16em] text-brass-600">{w.day}</p>}
        <h3 className="mt-3 font-[family-name:var(--font-serif-display)] text-2xl font-semibold leading-snug text-navy-950 sm:text-3xl">{s?.title || v.title}</h3>
        {s?.speaker && <p className="mt-3 text-navy-600">{s.speaker}</p>}
        <span className="mt-6 inline-flex items-center gap-2 text-[15px] font-semibold text-navy-900 group-hover:text-brass-600">
          <PlayCircle className="h-5 w-5" />{v.kind === "live" || v.kind === "upcoming" ? L.watchLive : L.openOnYouTube}
        </span>
      </div>
    </a>
  );
}

/** Home: the channel's Shorts in a row (latest or most watched, set in the Website tab). */
export function ShortsSection({ site, shorts }: { site: SiteData; shorts: YtVideo[] }) {
  const channel = channelUrl(site);
  // Shorts from more than one channel are labelled with their channel.
  const several = new Set(shorts.map((v) => v.channelId).filter(Boolean)).size > 1;
  return (
    <section className="bg-navy-950" data-testid="site-shorts">
      <div className={`${ui.container} py-20`}>
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.2em] text-brass-300">{L.fromChannel}</p>
            <h2 className="mt-2 font-[family-name:var(--font-serif-display)] text-3xl font-semibold text-ivory sm:text-4xl">{L.shortsTitle}</h2>
          </div>
          {channel && <a href={`${channel.replace(/\/+$/, "")}/shorts`} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1.5 text-[15px] font-semibold text-brass-300 hover:text-brass-200">{L.allShorts}<ArrowUpRight className="h-4 w-4" /></a>}
        </div>
        <ul className="mt-10 flex snap-x gap-4 overflow-x-auto pb-4 sm:grid sm:grid-cols-3 sm:overflow-visible sm:pb-0 lg:grid-cols-6">
          {shorts.map((v) => (
            <li key={v.id} className="w-40 shrink-0 snap-start sm:w-auto">
              <a href={watch(v)} target="_blank" rel="noopener noreferrer" className="group block" data-testid="site-short">
                {/* A Short's standard thumbnail holds the upright frame in its middle; this crop shows just that. */}
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={`https://i.ytimg.com/vi/${v.id}/hqdefault.jpg`} alt="" loading="lazy" className="aspect-[9/16] w-full rounded-xl object-cover ring-1 ring-navy-800 transition-opacity group-hover:opacity-85" />
                <p className="mt-3 line-clamp-2 text-sm font-medium leading-snug text-ivory">{v.title}</p>
                {(several && v.channelTitle) || v.views > 0 ? (
                  <p className="mt-1 text-xs text-navy-300">{[several ? v.channelTitle : "", v.views > 0 ? formatViews(v.views) : ""].filter(Boolean).join(" · ")}</p>
                ) : null}
              </a>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}

function VideoCard({ site, v }: { site: SiteData; v: YtVideo }) {
  const s = sermonFor(site, v);
  const w = when(v);
  return (
    <a href={watch(v)} target="_blank" rel="noopener noreferrer" className={`${ui.card} group flex flex-col overflow-hidden transition-shadow hover:shadow-lg`} data-testid="site-video">
      <div className="relative">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={v.thumbnail} alt="" loading="lazy" className="aspect-video w-full object-cover" />
        {v.durationSec > 0 && <span className="absolute bottom-2 right-2 rounded bg-navy-950/85 px-2 py-0.5 text-xs font-semibold text-white">{formatDuration(v.durationSec)}</span>}
      </div>
      <div className="flex flex-1 flex-col p-6">
        {w && <p className="text-xs font-semibold uppercase tracking-[0.16em] text-brass-600">{w.day}</p>}
        <h3 className="mt-2 font-[family-name:var(--font-serif-display)] text-xl font-semibold leading-snug text-navy-950 group-hover:text-navy-700">{s?.title || v.title}</h3>
        <div className="mt-auto flex flex-wrap items-center justify-between gap-2 pt-4 text-sm text-navy-500">
          <span>{s?.speaker || (v.views ? formatViews(v.views) : "")}</span>
          <span className="inline-flex items-center gap-1 font-semibold text-navy-900">YouTube<ArrowUpRight className="h-4 w-4" /></span>
        </div>
      </div>
    </a>
  );
}

/** Sermons: every recorded live stream from the channel (newest first), else the sermons marked in the app. */
export function SermonsView({ site, yt }: ViewProps) {
  const videos = yt?.videos;
  const past = videos ? pastSermons(videos) : [];
  const channel = channelUrl(site);
  return (
    <>
      <PageHero eyebrow={site.church.name} title={L.sermons}>{past.length > 0 && <p>{L.sermonsFromYouTube}</p>}</PageHero>
      <div className={`${ui.container} py-20`}>
        {past.length > 0 ? (
          <>
            <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3" data-testid="site-videos">{past.map((v) => <VideoCard key={v.id} site={site} v={v} />)}</div>
            {channel && <div className="mt-12 text-center"><a href={`${channel.replace(/\/+$/, "")}/streams`} target="_blank" rel="noopener noreferrer" className={ui.btnOutline}>{L.allOnYouTube}<ArrowUpRight className="ml-2 h-4 w-4" /></a></div>}
          </>
        ) : site.sermons.length === 0
          ? <p className="text-center text-lg text-navy-600">{L.noSermons}</p>
          : <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">{site.sermons.map((s) => <SermonCard key={s.id} s={s} />)}</div>}
      </div>
    </>
  );
}

/** Live: the live stream (or the next scheduled one) with that service's details; else the latest sermon. */
export function LiveView({ site, yt }: ViewProps) {
  const c = site.church;
  const videos = yt?.videos;
  const channel = channelUrl(site);
  const now = videos ? liveNow(videos) : null;
  const latest = videos ? pastSermons(videos)[0] : undefined;
  return (
    <>
      {/* Checks for a new live stream every minute while the page is open. */}
      <AutoRefresh seconds={60} />
      {now ? <LiveStream site={site} v={now} /> : (
        <>
          <PageHero eyebrow={c.serviceTimes || undefined} title={videos ? L.notLive : L.liveTitle}>
            <p>{videos ? L.notLiveText : L.liveText}</p>
            {channel && <div className="mt-8"><a className={ui.btnPrimary} href={`${channel.replace(/\/+$/, "")}/live`} target="_blank" rel="noopener noreferrer" data-testid="site-live-link"><PlayCircle className="mr-2 h-5 w-5" />{L.openChannelLive}<ArrowUpRight className="ml-1 h-4 w-4" /></a></div>}
          </PageHero>
          {/* Without the channel's video list, YouTube's own "this channel's live stream" player still shows a live service. */}
          {!videos && c.youtube?.id && (
            <section className={`${ui.narrow} py-16`}>
              <iframe className="aspect-video w-full rounded-2xl bg-navy-950 shadow-lg" src={`https://www.youtube-nocookie.com/embed/live_stream?channel=${c.youtube.id}`} title={L.liveTitle} allow={iframeAllow} allowFullScreen data-testid="site-live-player" />
            </section>
          )}
          {latest && (
            <section className={`${ui.narrow} py-16`}>
              <SectionHead eyebrow={L.latestSermon} title={sermonFor(site, latest)?.title || latest.title} />
              <iframe className="mt-8 aspect-video w-full rounded-2xl shadow-lg" src={embed(latest.id)} title={latest.title} loading="lazy" allow={iframeAllow} allowFullScreen />
            </section>
          )}
        </>
      )}
    </>
  );
}

function LiveStream({ site, v }: { site: SiteData; v: YtVideo }) {
  const s = sermonFor(site, v);
  const w = when(v);
  const live = v.kind === "live";
  return (
    <>
      <section className="bg-navy-950">
        <div className={`${ui.container} max-w-5xl py-10 sm:py-14`}>
          <div className="flex flex-wrap items-center gap-3">
            {live
              ? <span className="inline-flex items-center gap-1.5 rounded-full bg-red-600 px-3 py-1 text-xs font-bold uppercase tracking-wide text-white" data-testid="site-live-badge"><Radio className="h-3.5 w-3.5" />{L.liveNow}</span>
              : <span className="rounded-full border border-brass-300 px-3 py-1 text-xs font-bold uppercase tracking-wide text-brass-300">{L.nextLive}</span>}
            {w && <span className="text-sm text-navy-200">{w.day} · {live ? L.startedAt : L.startsAt} {w.time}</span>}
          </div>
          <iframe className="mt-6 aspect-video w-full rounded-2xl bg-black shadow-2xl" src={embed(v.id)} title={v.title} allow={iframeAllow} allowFullScreen data-testid="site-live-player" />
        </div>
      </section>
      <section className={`${ui.container} max-w-5xl py-14`}>
        {w && <p className={ui.eyebrow}>{w.day}</p>}
        <h1 className="mt-3 font-[family-name:var(--font-serif-display)] text-3xl font-semibold leading-tight text-navy-950 sm:text-4xl" data-testid="site-live-title">{s?.title || v.title}</h1>
        <dl className="mt-6 grid grid-cols-1 gap-4 text-[15px] sm:grid-cols-3">
          {s?.speaker && <div><dt className="text-xs font-semibold uppercase tracking-[0.16em] text-navy-500">{L.speaker}</dt><dd className="mt-1 text-navy-950">{s.speaker}</dd></div>}
          {s?.serviceName && <div><dt className="text-xs font-semibold uppercase tracking-[0.16em] text-navy-500">{L.serviceTimes}</dt><dd className="mt-1 text-navy-950">{s.serviceName}</dd></div>}
          {w && <div><dt className="text-xs font-semibold uppercase tracking-[0.16em] text-navy-500">{live ? L.startedAt : L.startsAt}</dt><dd className="mt-1 text-navy-950">{w.time}</dd></div>}
        </dl>
        {s && <div className="mt-8"><Verses s={s} /></div>}
        {s?.gist && <Paras text={s.gist} className={`mt-8 ${ui.prose}`} />}
        <div className="mt-10 flex flex-wrap gap-3">
          <a href={watch(v)} target="_blank" rel="noopener noreferrer" className={ui.btnOutline}>{L.openOnYouTube}<ArrowUpRight className="ml-2 h-4 w-4" /></a>
          <Link href="/prayer" className={ui.btnOutline}>{L.prayer}</Link>
        </div>
      </section>
    </>
  );
}
