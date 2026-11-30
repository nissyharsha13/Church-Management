import { Suspense } from "react";
import { InviteView } from "./InviteView";

export default function Page({ params }: PageProps<"/invite/[token]">) {
  return (
    <Suspense fallback={null}>
      <Invite params={params} />
    </Suspense>
  );
}

async function Invite({ params }: Pick<PageProps<"/invite/[token]">, "params">) {
  const { token } = await params;
  return <InviteView token={token} />;
}
