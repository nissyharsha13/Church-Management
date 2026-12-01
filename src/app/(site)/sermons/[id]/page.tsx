import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { getSite } from "@/modules/website/data";
import { L } from "@/modules/website/labels";
import { ui } from "@/modules/website/ui";
import { SermonView } from "@/modules/website/views";

export const metadata: Metadata = { title: "Sermon" };

export default function Page({ params }: PageProps<"/sermons/[id]">) {
  return <Suspense fallback={<div className="min-h-[60vh]" />}><Sermon params={params} /></Suspense>;
}

async function Sermon({ params }: Pick<PageProps<"/sermons/[id]">, "params">) {
  const { id } = await params;
  const site = await getSite();
  const sid = decodeURIComponent(id);
  if (site?.sermons.some((s) => s.id === sid)) return <SermonView site={site} id={sid} />;
  // Not on the website. Before the website (D-028) the team's sermon pages lived at this address, so offer the app.
  return (
    <div className="mx-auto max-w-xl px-4 py-16 text-center" data-testid="site-sermon-missing">
      <p className="text-lg text-navy-700">{L.sermonNotOnSite}</p>
      <div className="mt-6 flex flex-wrap justify-center gap-3">
        <Link className={ui.btnOutline} href="/sermons">{L.allSermons}</Link>
        <Link className={ui.btnPrimary} href={`/app/sermons/${encodeURIComponent(sid)}`}>{L.openInApp}</Link>
      </div>
    </div>
  );
}
