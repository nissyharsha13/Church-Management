import type { Metadata } from "next";
import { getSite } from "@/modules/website/data";
import { NoticesView } from "@/modules/website/views";

export const metadata: Metadata = { title: "Notices" };

export default async function Page() {
  const site = await getSite();
  return site ? <NoticesView site={site} /> : null;
}
