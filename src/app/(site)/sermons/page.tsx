import type { Metadata } from "next";
import { getSite } from "@/modules/website/data";
import { SermonsView } from "@/modules/website/videoViews";
import { getAllVideos } from "@/modules/website/youtube";

export const metadata: Metadata = { title: "Sermons" };

export default async function Page() {
  const [site, videos] = await Promise.all([getSite(), getAllVideos()]);
  return site ? <SermonsView site={site} videos={videos} /> : null;
}
