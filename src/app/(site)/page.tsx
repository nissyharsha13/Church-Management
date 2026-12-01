import { getSite } from "@/modules/website/data";
import { HomeView } from "@/modules/website/views";

export default async function Home() {
  const site = await getSite();
  return site ? <HomeView site={site} /> : null;
}
