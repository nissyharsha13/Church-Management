import { Suspense } from "react";
import { LoginView } from "./LoginView";

export default function LoginPage({ searchParams }: PageProps<"/login">) {
  return (
    <Suspense fallback={null}>
      <Login searchParams={searchParams} />
    </Suspense>
  );
}

async function Login({ searchParams }: Pick<PageProps<"/login">, "searchParams">) {
  const sp = await searchParams;
  const raw = typeof sp.next === "string" ? sp.next : "/app";
  const next = raw.startsWith("/") && !raw.startsWith("//") ? raw : "/app";
  return <LoginView next={next} error={typeof sp.error === "string" ? sp.error : null} />;
}
