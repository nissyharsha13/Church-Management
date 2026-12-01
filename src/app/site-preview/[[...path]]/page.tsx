import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { getPreviewSite } from "@/modules/website/data";
import { AboutView, GiveView, HomeView, LiveView, NoticesView, PrayerView, SermonsView, SiteShell, SiteUnavailable, VisitView } from "@/modules/website/views";
import type { SiteData } from "@/modules/website/types";

/** Website preview with drafts, for the church's website editors (D-028). Signed-in only (proxy + RLS). */
export const metadata: Metadata = { title: "Website preview", robots: { index: false, follow: false } };

const VIEWS: Record<string, (p: { site: SiteData }) => React.ReactNode> = {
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
  const site = await getPreviewSite();
  if (!site) return <SiteUnavailable />;
  return <SiteShell site={site}><View site={site} /></SiteShell>;
}
