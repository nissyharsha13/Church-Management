import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { getPreviewSite } from "@/modules/website/data";
import { AboutView, GiveView, HomeView, NoticesView, PrayerView, SiteShell, SiteUnavailable, VisitView } from "@/modules/website/views";
import { LiveView, SermonsView } from "@/modules/website/videoViews";
import { getAllVideos } from "@/modules/website/youtube";
import type { YtVideo } from "@/modules/website/youtubeFeed";
import type { SiteData } from "@/modules/website/types";

/** Website preview with drafts, for the church's website editors (D-028). Signed-in only (proxy + RLS). */
export const metadata: Metadata = { title: "Website preview", robots: { index: false, follow: false } };

const VIEWS: Record<string, (p: { site: SiteData; videos?: YtVideo[] | null }) => React.ReactNode> = {
  "": HomeView, about: AboutView, visit: VisitView, give: GiveView, prayer: PrayerView,
  sermons: SermonsView, live: LiveView, notices: NoticesView,
};

export default function Page({ params }: PageProps<"/site-preview/[[...path]]">) {
  return <Suspense fallback={null}><Preview params={params} /></Suspense>;
}

async function Preview({ params }: Pick<PageProps<"/site-preview/[[...path]]">, "params">) {
  const { path } = await params;
  const View = VIEWS[(path ?? []).join("/")];
  if (!View) notFound();
  const [site, videos] = await Promise.all([getPreviewSite(), getAllVideos()]);
  if (!site) return <SiteUnavailable />;
  return <SiteShell site={site}><View site={site} videos={videos} /></SiteShell>;
}
