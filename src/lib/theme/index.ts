"use client";

import { useCallback, useEffect, useState } from "react";
import { THEME_KEY as KEY } from "./boot";

/** Light / Dark / System, remembered on this device (D-020). */
export type ThemePref = "system" | "light" | "dark";

function readPref(): ThemePref {
  try {
    const v = localStorage.getItem(KEY);
    return v === "light" || v === "dark" ? v : "system";
  } catch { return "system"; }
}

export function applyTheme(pref: ThemePref) {
  const dark = pref === "dark" || (pref === "system" && window.matchMedia("(prefers-color-scheme: dark)").matches);
  document.documentElement.classList.toggle("dark", dark);
}

/** Current preference + setter; follows the system setting live when on "System", and other tabs. */
export function useTheme() {
  const [pref, setPref] = useState<ThemePref>("system");
  useEffect(() => {
    const id = setTimeout(() => setPref(readPref()), 0);
    const mq = window.matchMedia("(prefers-color-scheme: dark)");
    const onSystem = () => { if (readPref() === "system") applyTheme("system"); };
    const onStorage = (e: StorageEvent) => { if (e.key === KEY) { const p = readPref(); setPref(p); applyTheme(p); } };
    mq.addEventListener("change", onSystem);
    window.addEventListener("storage", onStorage);
    return () => { clearTimeout(id); mq.removeEventListener("change", onSystem); window.removeEventListener("storage", onStorage); };
  }, []);
  const set = useCallback((p: ThemePref) => {
    try { if (p === "system") localStorage.removeItem(KEY); else localStorage.setItem(KEY, p); } catch { /* storage blocked */ }
    setPref(p);
    applyTheme(p);
  }, []);
  return { pref, set };
}
