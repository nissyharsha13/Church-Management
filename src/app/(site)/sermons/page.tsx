import type { Metadata } from "next";
import { getSite } from "@/modules/website/data";
import { SermonsView } from "@/modules/website/views";

export const metadata: Metadata = { title: "Sermons" };

export default async function Page() {
  const site = await getSite();
  return site ? <SermonsView site={site} /> : null;
}
