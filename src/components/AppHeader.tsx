"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
import { BookOpen, Ellipsis, Film, Globe, HandHeart, Megaphone, Settings, Users } from "lucide-react";
import { useCan } from "@/lib/session";
import { SyncBadge } from "@/lib/sync/DataSync";
import { useChurch } from "@/lib/church/useChurch";
import { ChurchLogo, Wordmark } from "@/components/ChurchLogo";
import { useT, useUILang } from "@/lib/i18n";
import { UserMenu } from "@/components/UserMenu";
import { BottomSheet } from "@/components/BottomSheet";
import { useAppTheme } from "@/lib/themes/useAppTheme";
import { greeting } from "@/lib/themes/themes";
import { Motif } from "@/lib/themes/icons";

export function AppHeader() {
  const t = useT();
  const path = usePathname();
  const settings = useChurch();
  const can = useCan();
  const theme = useAppTheme();
  const lang = useUILang();
  const festive = theme?.occasion && theme.theme.icon ? { icon: theme.theme.icon, g: greeting(theme.occasion) } : null;
  const nav = [
    { href: "/app", label: t("sermons"), icon: BookOpen, active: path === "/app" || path.startsWith("/app/sermons") },
    { href: "/app/library", label: t("library"), icon: Film, active: path.startsWith("/app/library") },
    { href: "/app/notices", label: t("notices"), icon: Megaphone, active: path.startsWith("/app/notices") },
    ...(can.website ? [{ href: "/app/website", label: t("website"), icon: Globe, active: path.startsWith("/app/website") }] : []),
    ...(can.prayer ? [{ href: "/app/prayer", label: t("prayerNav"), icon: HandHeart, active: path.startsWith("/app/prayer") }] : []),
    ...(can.team ? [{ href: "/app/team", label: t("team"), icon: Users, active: path.startsWith("/app/team") }] : []),
    { href: "/app/settings", label: t("settings"), icon: Settings, active: path.startsWith("/app/settings") },
  ];
  // Phones: up to five tabs; with more, the last tab is "More" and opens the rest.
  const [more, setMore] = useState(false);
  const overflow = nav.length > 5;
  const tabs = overflow ? nav.slice(0, 4) : nav;
  const extra = overflow ? nav.slice(4) : [];
  const extraActive = extra.some((n) => n.active);
  const tab = (active: boolean) => `flex min-h-14 min-w-0 flex-1 flex-col items-center justify-center gap-0.5 text-[11px] font-medium ${active ? "text-gold-700" : "text-stone-500"}`;
  return (
    <>
    <header className="sticky top-0 z-20 border-b border-gold-200 bg-surface/95 backdrop-blur">
      <div className="mx-auto flex max-w-6xl items-center gap-2 px-4 pb-2.5 pt-[max(0.625rem,env(safe-area-inset-top))]">
        <Link href="/app" className="mr-1 flex items-center gap-2.5 sm:mr-3">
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
        {festive && (
          <span className="hidden items-center gap-1.5 rounded-full bg-gold-50 px-2.5 py-1 text-xs font-medium text-gold-800 ring-1 ring-gold-200 md:inline-flex" title={`${festive.g.en}\n${festive.g.te}`} data-testid="app-festival">
            <Motif id={festive.icon} className="h-3.5 w-3.5" />
            <span className="max-w-40 truncate">{lang === "te" ? festive.g.te.split(" — ")[0] : festive.g.en.split(" — ")[0]}</span>
          </span>
        )}
        <SyncBadge />
        <UserMenu />
      </div>
      <div className="h-px bg-[linear-gradient(90deg,transparent,var(--color-gold-400),transparent)]" />
    </header>
      {/* Phones (D-025): bottom tab bar with labels, clear of the home bar. Outside the header on purpose:
          its blur would otherwise pin a fixed bar to the header instead of the screen. */}
      <nav className="fixed inset-x-0 bottom-0 z-30 flex border-t border-stone-200 bg-surface/95 pb-[env(safe-area-inset-bottom)] backdrop-blur sm:hidden" data-testid="tab-bar">
        {tabs.map(({ href, label, icon: Icon, active }) => (
          <Link key={href} href={href} aria-current={active ? "page" : undefined} className={tab(active)}>
            <Icon className={`h-5 w-5 ${active ? "stroke-[2.4]" : ""}`} />
            <span className="max-w-full truncate px-1">{label}</span>
          </Link>
        ))}
        {overflow && (
          <button type="button" className={tab(extraActive)} onClick={() => setMore(true)} aria-haspopup="dialog" data-testid="tab-more">
            <Ellipsis className={`h-5 w-5 ${extraActive ? "stroke-[2.4]" : ""}`} />
            <span className="max-w-full truncate px-1">{t("more")}</span>
          </button>
        )}
      </nav>
      <BottomSheet open={more} onClose={() => setMore(false)} title={t("more")} testId="more-sheet">
        <div className="p-2">
          {extra.map(({ href, label, icon: Icon, active }) => (
            <Link key={href} href={href} onClick={() => setMore(false)} aria-current={active ? "page" : undefined}
              className={`flex min-h-12 items-center gap-3 rounded-xl px-3 text-base ${active ? "bg-gold-50 text-gold-800" : "hover:bg-stone-100"}`}>
              <Icon className="h-5 w-5" />{label}
            </Link>
          ))}
        </div>
      </BottomSheet>
    </>
  );
}
