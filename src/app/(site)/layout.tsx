import type { Metadata } from "next";
import { getSite } from "@/modules/website/data";
import { pageText } from "@/modules/website/ui";
import { SiteShell, SiteUnavailable } from "@/modules/website/views";

/** The public church website (D-028). Pages are prerendered from the published content and cached. */
export async function generateMetadata(): Promise<Metadata> {
  const site = await getSite();
  if (!site) return {};
  const name = site.church.name;
  return {
    title: { default: name, template: `%s · ${name}` },
    description: pageText(site, "site")("description").en,
    openGraph: { siteName: name, type: "website" },
  };
}

export default async function SiteLayout({ children }: LayoutProps<"/">) {
  const site = await getSite();
  if (!site) return <SiteUnavailable />;
  return <SiteShell site={site}>{children}</SiteShell>;
}
