import type { Metadata } from "next";
import { getSite } from "@/modules/website/data";
import { GiveView } from "@/modules/website/views";

export const metadata: Metadata = { title: "Give" };

export default async function Page() {
  const site = await getSite();
  return site ? <GiveView site={site} /> : null;
}
