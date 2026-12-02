import type { Metadata } from "next";
import { getSite } from "@/modules/website/data";
import { SermonsView } from "@/modules/website/videoViews";
import { getSiteVideos } from "@/modules/website/youtube";

export const metadata: Metadata = { title: "Sermons" };

export default async function Page() {
  const site = await getSite();
  return site ? <SermonsView site={site} yt={await getSiteVideos(site, { archive: true })} /> : null;
}
