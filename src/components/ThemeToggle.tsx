"use client";

import { Monitor, Moon, Sun } from "lucide-react";
import { useT } from "@/lib/i18n";
import { useTheme, type ThemePref } from "@/lib/theme";

const NEXT: Record<ThemePref, ThemePref> = { system: "light", light: "dark", dark: "system" };

/** One button: Light → Dark → System. */
export function ThemeToggle({ className = "btn-ghost px-2" }: { className?: string }) {
  const t = useT();
  const { pref, set } = useTheme();
  const Icon = pref === "dark" ? Moon : pref === "light" ? Sun : Monitor;
  const label = `${t("theme")}: ${t(`theme_${pref}`)}`;
  return (
    <button className={className} onClick={() => set(NEXT[pref])} title={label} aria-label={label} data-testid="theme-toggle" data-pref={pref}>
      <Icon className="h-4 w-4" />
    </button>
  );
}
