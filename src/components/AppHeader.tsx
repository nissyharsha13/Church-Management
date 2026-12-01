"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { BookOpen, Film, Megaphone, Settings, Users } from "lucide-react";
import { useCan } from "@/lib/session";
import { SyncBadge } from "@/lib/sync/DataSync";
import { useChurch } from "@/lib/church/useChurch";
import { ChurchLogo, Wordmark } from "@/components/ChurchLogo";
import { useT } from "@/lib/i18n";
import { UserMenu } from "@/components/UserMenu";

export function AppHeader() {
  const t = useT();
  const path = usePathname();
  const settings = useChurch();
  const can = useCan();
  const nav = [
    { href: "/", label: t("sermons"), icon: BookOpen, active: path === "/" || path.startsWith("/sermons") },
    { href: "/library", label: t("library"), icon: Film, active: path.startsWith("/library") },
    { href: "/notices", label: t("notices"), icon: Megaphone, active: path.startsWith("/notices") },
    ...(can.team ? [{ href: "/team", label: t("team"), icon: Users, active: path.startsWith("/team") }] : []),
    { href: "/settings", label: t("settings"), icon: Settings, active: path.startsWith("/settings") },
  ];
  return (
    <>
    <header className="sticky top-0 z-20 border-b border-gold-200 bg-surface/95 backdrop-blur">
      <div className="mx-auto flex max-w-6xl items-center gap-2 px-4 pb-2.5 pt-[max(0.625rem,env(safe-area-inset-top))]">
        <Link href="/" className="mr-1 flex items-center gap-2.5 sm:mr-3">
          <ChurchLogo className="h-9 w-9" onLight />
          <span className="hidden flex-col leading-none sm:flex">
            <Wordmark className="text-lg" onLight />
            {settings.nameTe && <span className="mt-0.5 text-[11px] font-medium text-gold-700">{settings.nameTe}</span>}
          </span>
        </Link>
        {/* Tablets and computers: links in the header. Phones: a tab bar at the bottom (below). */}
        <nav className="hidden flex-1 gap-1 sm:flex">
          {nav.map(({ href, label, icon: Icon, active }) => (
            <Link key={href} href={href} className={`btn ${active ? "bg-gold-50 text-gold-700" : "text-stone-600 hover:bg-stone-100"}`}>
              <Icon className="h-4 w-4" />
              <span className="hidden lg:inline">{label}</span>
            </Link>
          ))}
        </nav>
        <span className="flex-1 sm:hidden">
          <Wordmark className="text-base" onLight />
        </span>
        <SyncBadge />
        <UserMenu />
      </div>
      <div className="h-px bg-[linear-gradient(90deg,transparent,#d4a52c,transparent)]" />
    </header>
      {/* Phones (D-025): bottom tab bar with labels, clear of the home bar. Outside the header on purpose:
          its blur would otherwise pin a fixed bar to the header instead of the screen. */}
      <nav className="fixed inset-x-0 bottom-0 z-30 flex border-t border-stone-200 bg-surface/95 pb-[env(safe-area-inset-bottom)] backdrop-blur sm:hidden" data-testid="tab-bar">
        {nav.map(({ href, label, icon: Icon, active }) => (
          <Link key={href} href={href} aria-current={active ? "page" : undefined}
            className={`flex min-h-14 min-w-0 flex-1 flex-col items-center justify-center gap-0.5 text-[11px] font-medium ${active ? "text-gold-700" : "text-stone-500"}`}>
            <Icon className={`h-5 w-5 ${active ? "stroke-[2.4]" : ""}`} />
            <span className="max-w-full truncate px-1">{label}</span>
          </Link>
        ))}
      </nav>
    </>
  );
}
