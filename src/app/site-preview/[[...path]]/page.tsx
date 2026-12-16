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

export default function Page({ params, searchParams }: PageProps<"/site-preview/[[...path]]">) {
  return <Suspense fallback={null}><Preview params={params} searchParams={searchParams} /></Suspense>;
}

async function Preview({ params, searchParams }: Pick<PageProps<"/site-preview/[[...path]]">, "params" | "searchParams">) {
  const { path } = await params;
  // ?theme=christmas previews a theme from Settings → Themes (D-034).
  const q = (await searchParams).theme;
  const theme = typeof q === "string" ? q : undefined;
  // A signed-in editor's drafts: always rendered on request (the sign-in session reads the clock).
  await connection();
  const View = VIEWS[(path ?? []).join("/")];
  if (!View) notFound();
  const site = await getPreviewSite();
  if (!site) return <SiteUnavailable />;
  const key = (path ?? []).join("/");
  const yt = ["", "sermons", "live"].includes(key) ? await getSiteVideos(site, { archive: key !== "live", shorts: key === "" }) : null;
  return <SiteShell site={site} theme={theme}><View site={site} yt={yt} theme={theme} /></SiteShell>;
}
