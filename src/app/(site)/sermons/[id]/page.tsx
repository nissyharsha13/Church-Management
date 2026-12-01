import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { getSite } from "@/modules/website/data";
import { L } from "@/modules/website/labels";
import { T } from "@/modules/website/ui";
import { SermonView } from "@/modules/website/views";

export async function generateMetadata({ params }: PageProps<"/sermons/[id]">): Promise<Metadata> {
  const { id } = await params;
  const s = (await getSite())?.sermons.find((x) => x.id === decodeURIComponent(id));
  return s ? { title: s.title, description: s.gist || undefined } : {};
}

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
      <p className="text-lg text-stone-700 dark:text-stone-300"><T v={L.sermonNotOnSite} /></p>
      <div className="mt-6 flex flex-wrap justify-center gap-3">
        <Link className="rounded-xl border border-gold-400 px-5 py-2.5 font-semibold text-gold-900 dark:text-gold-200" href="/sermons"><T v={L.allSermons} /></Link>
        <Link className="rounded-xl bg-[image:var(--gold-gloss-deep)] px-5 py-2.5 font-semibold text-white" href={`/app/sermons/${encodeURIComponent(sid)}`}><T v={L.openInApp} /></Link>
      </div>
    </div>
  );
}
