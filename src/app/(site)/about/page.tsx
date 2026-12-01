import type { Metadata } from "next";
import { getSite } from "@/modules/website/data";
import { AboutView } from "@/modules/website/views";

export const metadata: Metadata = { title: "About us" };

export default async function Page() {
  const site = await getSite();
  return site ? <AboutView site={site} /> : null;
}
