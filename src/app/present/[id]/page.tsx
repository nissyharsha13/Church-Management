import { Suspense } from "react";
import { redirect } from "next/navigation";

/** The live console now lives on the sermon page (D-019). Old links keep working. */
export default function Page({ params }: PageProps<"/present/[id]">) {
  return (
    <Suspense fallback={null}>
      <Go params={params} />
    </Suspense>
  );
}

async function Go({ params }: { params: PageProps<"/present/[id]">["params"] }): Promise<null> {
  const { id } = await params;
  redirect(`/app/sermons/${id}?mode=live`);
}
