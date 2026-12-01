import type { Metadata } from "next";
import { getSite } from "@/modules/website/data";
import { PrayerView } from "@/modules/website/views";

export const metadata: Metadata = { title: "Prayer request" };

export default async function Page() {
  const site = await getSite();
  return site ? <PrayerView site={site} /> : null;
}
