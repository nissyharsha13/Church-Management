import { Suspense } from "react";
import { AppHeader } from "@/components/AppHeader";
import { AccessGate } from "@/components/AccessGate";

export default function AppLayout({ children }: LayoutProps<"/app">) {
  return (
    <>
      <Suspense fallback={<div className="h-[57px] border-b border-stone-200 bg-surface" />}>
        <AppHeader />
      </Suspense>
      {/* Phones: room at the bottom for the tab bar. */}
      <main className="mx-auto max-w-6xl px-4 pb-[calc(5rem+env(safe-area-inset-bottom))] pt-5 sm:py-6"><AccessGate>{children}</AccessGate></main>
    </>
  );
}
