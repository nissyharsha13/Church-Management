import { Suspense } from "react";
import { AppHeader } from "@/components/AppHeader";
import { AccessGate } from "@/components/AccessGate";

export default function AppLayout({ children }: LayoutProps<"/">) {
  return (
    <>
      <Suspense fallback={<div className="h-[57px] border-b border-stone-200 bg-surface" />}>
        <AppHeader />
      </Suspense>
      <main className="mx-auto max-w-6xl px-4 py-6"><AccessGate>{children}</AccessGate></main>
    </>
  );
}
