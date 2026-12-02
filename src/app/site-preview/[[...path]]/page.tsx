import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { connection } from "next/server";
import { Suspense } from "react";
import { getPreviewSite } from "@/modules/website/data";
import { AboutView, GiveView, HomeView, NoticesView, PrayerView, SiteShell, SiteUnavailable, VisitView } from "@/modules/website/views";
import { LiveView, SermonsView } from "@/modules/website/videoViews";
import { getSiteVideos } from "@/modules/website/youtube";
import type { ViewProps } from "@/modules/website/views";

/** Website preview with drafts, for the church's website editors (D-028). Signed-in only (proxy + RLS). */
export const metadata: Metadata = { title: "Website preview", robots: { index: false, follow: false } };

const VIEWS: Record<string, (p: ViewProps) => React.ReactNode> = {
  "": HomeView, about: AboutView, visit: VisitView, give: GiveView, prayer: PrayerView,
  sermons: SermonsView, live: LiveView, notices: NoticesView,
};

export default function Page({ params }: PageProps<"/site-preview/[[...path]]">) {
  return <Suspense fallback={null}><Preview params={params} /></Suspense>;
}

async function Preview({ params }: Pick<PageProps<"/site-preview/[[...path]]">, "params">) {
  const { path } = await params;
  // A signed-in editor's drafts: always rendered on request (the sign-in session reads the clock).
  await connection();
  const View = VIEWS[(path ?? []).join("/")];
  if (!View) notFound();
  const site = await getPreviewSite();
  if (!site) return <SiteUnavailable />;
  const key = (path ?? []).join("/");
  const yt = ["", "sermons", "live"].includes(key) ? await getSiteVideos(site, { archive: key !== "live", shorts: key === "" }) : null;
  return <SiteShell site={site}><View site={site} yt={yt} /></SiteShell>;
}
