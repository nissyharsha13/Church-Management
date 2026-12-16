"use client";

import { useEffect, useState } from "react";
import { localDay } from "@/lib/db";
import { useChurch } from "@/lib/church/useChurch";
import { APP_THEME_KEY } from "@/lib/theme/boot";
import { activeTheme, type ActiveTheme } from "./themes";

/** Colours the app with today's theme (D-034) and returns it. Checks again every 10 minutes (midnight). */
export function useAppTheme(): ActiveTheme | null {
  const church = useChurch();
  const [day, setDay] = useState<string | null>(null);
  useEffect(() => {
    const tick = () => setDay(localDay(Date.now()));
    tick();
    const id = setInterval(tick, 10 * 60_000);
    return () => clearInterval(id);
  }, []);
  const active = day ? activeTheme(church.theme, "app", day) : null;
  const id = active?.theme.id, color = active?.theme.app;
  useEffect(() => {
    if (!id || !color) return;
    const h = document.documentElement;
    if (id === "classic") { h.removeAttribute("data-app-theme"); h.style.removeProperty("--tapp"); }
    else { h.setAttribute("data-app-theme", id); h.style.setProperty("--tapp", color); }
    try { localStorage.setItem(APP_THEME_KEY, JSON.stringify({ id, color })); } catch { /* storage blocked */ }
  }, [id, color]);
  // Leaving the app (e.g. for the website or a presentation screen) takes the colours away.
  useEffect(() => () => { document.documentElement.removeAttribute("data-app-theme"); document.documentElement.style.removeProperty("--tapp"); }, []);
  return active;
}
