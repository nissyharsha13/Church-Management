"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { Check, ChevronRight, Languages, LogOut, Monitor, Moon, Sun, UserRound } from "lucide-react";
import { setUILang, useT, useUILang } from "@/lib/i18n";
import type { UILang } from "@/lib/i18n/dictionary";
import { useSession } from "@/lib/session";
import { useTheme, type ThemePref } from "@/lib/theme";
import { Avatar } from "./Avatar";

/**
 * The name at the top right (D-023): Profile, Theme ▸, Language ▸, Sign out.
 * Theme and language open their choices right inside the menu; both are saved on this device.
 */
export function UserMenu({ compact = false }: { compact?: boolean }) {
  const t = useT();
  const lang = useUILang();
  const { pref, set: setTheme } = useTheme();
  const { session, signOut } = useSession();
  const [open, setOpen] = useState(false);
  const [sub, setSub] = useState<"theme" | "lang" | null>(null);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const onDown = (e: PointerEvent) => { if (!ref.current?.contains(e.target as Node)) setOpen(false); };
    // Capture phase: while the menu is open, keys don't reach page shortcuts (e.g. the live console).
    const onKey = (e: KeyboardEvent) => { if (e.key === "Escape") { e.stopPropagation(); setOpen(false); } };
    document.addEventListener("pointerdown", onDown);
    window.addEventListener("keydown", onKey, true);
    return () => { document.removeEventListener("pointerdown", onDown); window.removeEventListener("keydown", onKey, true); };
  }, [open]);

  if (session.status !== "ready") return null;
  const u = session.user;
  const toggle = () => { setOpen(!open); setSub(null); };
  const themes: [ThemePref, typeof Sun][] = [["light", Sun], ["dark", Moon], ["system", Monitor]];
  const langs: [UILang, string][] = [["en", "English"], ["te", "తెలుగు"]];
  const ThemeIcon = pref === "dark" ? Moon : pref === "light" ? Sun : Monitor;
  const item = "flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-left text-sm text-stone-700 hover:bg-stone-100";
  const choice = (active: boolean) => `flex w-full items-center gap-2.5 rounded-lg py-1.5 pl-9 pr-3 text-left text-sm ${active ? "font-semibold text-gold-800" : "text-stone-600 hover:bg-stone-100"}`;

  return (
    <div className="relative" ref={ref}>
      <button onClick={toggle} aria-haspopup="menu" aria-expanded={open} title={`${u.email} · ${t(`role_${session.role}`)}`} aria-label={t("openMenu")} data-testid="user-menu"
        className={`flex items-center gap-2 rounded-full py-1 pl-1 hover:bg-stone-100 ${compact ? "pr-1" : "pr-2.5"}`}>
        <Avatar name={u.name} email={u.email} url={u.photoUrl} size={30} />
        {!compact && <span className="hidden max-w-36 truncate text-sm font-medium text-stone-700 lg:inline" data-testid="user-menu-name">{u.name}</span>}
      </button>
      {open && (
        <div role="menu" data-testid="user-menu-panel"
          className="absolute right-0 top-full z-40 mt-2 w-64 rounded-xl border border-stone-200 bg-surface p-1.5 text-stone-900 shadow-lg">
          <div className="flex items-center gap-3 px-3 pb-2.5 pt-2">
            <Avatar name={u.name} email={u.email} url={u.photoUrl} size={40} />
            <div className="min-w-0">
              <div className="truncate font-semibold">{u.name}</div>
              <div className="truncate text-xs text-stone-500">{t(`role_${session.role}`)} · {session.church.name}</div>
            </div>
          </div>
          <div className="my-1 h-px bg-stone-200" />
          <Link href="/app/profile" role="menuitem" className={item} onClick={() => setOpen(false)} data-testid="menu-profile">
            <UserRound className="h-4 w-4 text-stone-500" />{t("profile")}
          </Link>

          <button role="menuitem" aria-expanded={sub === "theme"} className={item} onClick={() => setSub(sub === "theme" ? null : "theme")} data-testid="menu-theme">
            <ThemeIcon className="h-4 w-4 text-stone-500" />
            <span className="flex-1">{t("theme")}</span>
            <span className="text-xs text-stone-500">{t(`theme_${pref}`)}</span>
            <ChevronRight className={`h-4 w-4 text-stone-400 transition-transform ${sub === "theme" ? "rotate-90" : ""}`} />
          </button>
          {sub === "theme" && (
            <div role="group" aria-label={t("theme")}>
              {themes.map(([p, Icon]) => (
                <button key={p} role="menuitemradio" aria-checked={pref === p} className={choice(pref === p)} onClick={() => setTheme(p)} data-testid={`theme-${p}`}>
                  <Icon className="h-3.5 w-3.5" /><span className="flex-1">{t(`theme_${p}`)}</span>{pref === p && <Check className="h-4 w-4" />}
                </button>
              ))}
            </div>
          )}

          <button role="menuitem" aria-expanded={sub === "lang"} className={item} onClick={() => setSub(sub === "lang" ? null : "lang")} data-testid="menu-language">
            <Languages className="h-4 w-4 text-stone-500" />
            <span className="flex-1">{t("language")}</span>
            <span className="text-xs text-stone-500">{lang === "te" ? "తెలుగు" : "English"}</span>
            <ChevronRight className={`h-4 w-4 text-stone-400 transition-transform ${sub === "lang" ? "rotate-90" : ""}`} />
          </button>
          {sub === "lang" && (
            <div role="group" aria-label={t("language")}>
              {langs.map(([l, label]) => (
                <button key={l} role="menuitemradio" aria-checked={lang === l} className={choice(lang === l)} onClick={() => setUILang(l)} data-testid={`lang-${l}`}>
                  <span className="flex-1">{label}</span>{lang === l && <Check className="h-4 w-4" />}
                </button>
              ))}
            </div>
          )}

          <div className="my-1 h-px bg-stone-200" />
          <button role="menuitem" className={item} onClick={signOut} data-testid="sign-out">
            <LogOut className="h-4 w-4 text-stone-500" />{t("signOut")}
          </button>
        </div>
      )}
    </div>
  );
}
