import type { Metadata } from "next";
import { getSite } from "@/modules/website/data";
import { VisitView } from "@/modules/website/views";

export const metadata: Metadata = { title: "Visit us" };

export default async function Page() {
  const site = await getSite();
  return site ? <VisitView site={site} /> : null;
}
