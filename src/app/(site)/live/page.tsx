import type { Metadata } from "next";
import { getSite } from "@/modules/website/data";
import { LiveView } from "@/modules/website/videoViews";
import { getSiteVideos } from "@/modules/website/youtube";

export const metadata: Metadata = { title: "Live" };

export default async function Page() {
  const site = await getSite();
  return site ? <LiveView site={site} yt={await getSiteVideos(site)} /> : null;
}
