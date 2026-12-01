import { Suspense } from "react";
import { AccessGate } from "@/components/AccessGate";
import { SermonWorkspace, type Mode } from "@/modules/sermons/workspace/SermonWorkspace";

export default function Page({ params, searchParams }: PageProps<"/app/sermons/[id]">) {
  return (
    <Suspense fallback={<div className="min-h-screen bg-stone-100" />}>
      <Workspace params={params} searchParams={searchParams} />
    </Suspense>
  );
}

async function Workspace({ params, searchParams }: Pick<PageProps<"/app/sermons/[id]">, "params" | "searchParams">) {
  const { id } = await params;
  const m = (await searchParams).mode;
  const mode: Mode = m === "edit" || m === "live" ? m : "plan";
  return <AccessGate><SermonWorkspace key={id} id={id} initialMode={mode} /></AccessGate>;
}
