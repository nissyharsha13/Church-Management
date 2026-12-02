import { getSite } from "@/modules/website/data";
import { HomeView } from "@/modules/website/views";
import { getSiteVideos } from "@/modules/website/youtube";

export default async function Home() {
  const site = await getSite();
  return site ? <HomeView site={site} yt={await getSiteVideos(site, { archive: true, shorts: true })} /> : null;
}
