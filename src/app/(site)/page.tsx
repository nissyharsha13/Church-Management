import { getSite } from "@/modules/website/data";
import { HomeView } from "@/modules/website/views";
import { getAllVideos } from "@/modules/website/youtube";

export default async function Home() {
  const [site, videos] = await Promise.all([getSite(), getAllVideos()]);
  return site ? <HomeView site={site} videos={videos} /> : null;
}
