import type { Metadata } from "next";
import { getSite } from "@/modules/website/data";
import { LiveView } from "@/modules/website/videoViews";
import { getRecentVideos } from "@/modules/website/youtube";

export const metadata: Metadata = { title: "Live" };

export default async function Page() {
  const [site, videos] = await Promise.all([getSite(), getRecentVideos()]);
  return site ? <LiveView site={site} videos={videos} /> : null;
}
