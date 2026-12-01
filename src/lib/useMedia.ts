"use client";

import { useEffect, useSyncExternalStore } from "react";

/** Live result of a CSS media query (false while rendering on the server). */
export function useMediaQuery(query: string): boolean {
  return useSyncExternalStore(
    (onChange) => {
      const mq = window.matchMedia(query);
      mq.addEventListener("change", onChange);
      return () => mq.removeEventListener("change", onChange);
    },
    () => window.matchMedia(query).matches,
    () => false,
  );
}

/**
 * Phone-sized screen (D-025): narrower than a tablet, or a phone held sideways (short).
 * The sermon page switches to its compact layout: one-line header, tools row, notes, bottom dock.
 */
export const COMPACT_QUERY = "(max-width: 767px), (max-height: 500px)";
export function useCompact(): boolean {
  return useMediaQuery(COMPACT_QUERY);
}

/**
 * Keep the screen awake while `active` (a live service): phones dim and lock after a minute.
 * Re-acquired when the tab becomes visible again (the browser drops the lock when it's hidden).
 */
export function useWakeLock(active: boolean) {
  useEffect(() => {
    if (!active || typeof navigator === "undefined" || !("wakeLock" in navigator)) return;
    type Sentinel = { release: () => Promise<void> };
    const wl = (navigator as Navigator & { wakeLock: { request: (t: "screen") => Promise<Sentinel> } }).wakeLock;
    let lock: Sentinel | null = null;
    let stopped = false;
    const take = async () => {
      if (stopped || document.visibilityState !== "visible") return;
      try { lock = await wl.request("screen"); } catch { /* not allowed (e.g. low battery); fine */ }
    };
    const onVisible = () => { if (document.visibilityState === "visible") void take(); };
    void take();
    document.addEventListener("visibilitychange", onVisible);
    return () => {
      stopped = true;
      document.removeEventListener("visibilitychange", onVisible);
      void lock?.release().catch(() => {});
    };
  }, [active]);
}
