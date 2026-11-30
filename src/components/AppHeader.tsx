"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { ThemeToggle } from "@/components/ThemeToggle";
import { BookOpen, CircleUser, Film, Megaphone, LogOut, Settings, Users } from "lucide-react";
import { useCan, useSession } from "@/lib/session";
import { SyncBadge } from "@/lib/sync/DataSync";
import { useChurch } from "@/lib/church/useChurch";
import { ChurchLogo, Wordmark } from "@/components/ChurchLogo";
import { setUILang, useT, useUILang } from "@/lib/i18n";

export function AppHeader() {
  const t = useT();
  const lang = useUILang();
  const path = usePathname();
  const settings = useChurch();
  const { session, signOut } = useSession();
  const can = useCan();
  const nav = [
    { href: "/", label: t("sermons"), icon: BookOpen, active: path === "/" || path.startsWith("/sermons") },
    { href: "/library", label: t("library"), icon: Film, active: path.startsWith("/library") },
    { href: "/notices", label: t("notices"), icon: Megaphone, active: path.startsWith("/notices") },
    ...(can.team ? [{ href: "/team", label: t("team"), icon: Users, active: path.startsWith("/team") }] : []),
    { href: "/settings", label: t("settings"), icon: Settings, active: path.startsWith("/settings") },
  ];
  const toggleLang = () => setUILang(lang === "en" ? "te" : "en");
  return (
    <header className="sticky top-0 z-20 border-b border-gold-200 bg-surface/95 backdrop-blur">
      <div className="mx-auto flex max-w-6xl items-center gap-2 px-4 py-2.5">
        <Link href="/" className="mr-3 flex items-center gap-2.5">
          <ChurchLogo className="h-9 w-9" onLight />
          <span className="hidden flex-col leading-none sm:flex">
            <Wordmark className="text-lg" onLight />
            {settings.nameTe && <span className="mt-0.5 text-[11px] font-medium text-gold-700">{settings.nameTe}</span>}
          </span>
        </Link>
        <nav className="flex flex-1 gap-1">
          {nav.map(({ href, label, icon: Icon, active }) => (
            <Link key={href} href={href} className={`btn ${active ? "bg-gold-50 text-gold-700" : "text-stone-600 hover:bg-stone-100"}`}>
              <Icon className="h-4 w-4" />
              <span className="hidden sm:inline">{label}</span>
            </Link>
          ))}
        </nav>
        <ThemeToggle />
        <button onClick={toggleLang} className="btn-secondary" title={t("uiLanguage")}>
          {lang === "en" ? "తెలుగు" : "English"}
        </button>
        <SyncBadge />
        {session.status === "ready" && (
          <Link href="/account" className="btn-ghost max-w-40 px-2" title={`${session.user.email} · ${t(`role_${session.role}`)}`} data-testid="account-link">
            <CircleUser className="h-4 w-4 shrink-0" /><span className="hidden truncate md:inline">{session.user.name}</span>
          </Link>
        )}
        <button className="btn-ghost px-2" title={t("signOut")} onClick={signOut} data-testid="sign-out">
          <LogOut className="h-4 w-4" />
        </button>
      </div>
      <div className="h-px bg-[linear-gradient(90deg,transparent,#d4a52c,transparent)]" />
    </header>
  );
}
