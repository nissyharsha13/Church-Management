"use client";

import { useSyncExternalStore } from "react";
import { useLiveQuery } from "dexie-react-hooks";
import { db, DEFAULT_CHURCH_ID } from "@/lib/db";
import { dictionary, type DictKey, type UILang } from "./dictionary";

export function translate(lang: UILang, key: DictKey): string {
  return dictionary[key][lang] ?? dictionary[key].en;
}

/** Personal app language, per device (the church's default applies until someone picks one). */
const KEY = "ui-lang";
const listeners = new Set<() => void>();
function readPersonal(): UILang | null {
  try { const v = localStorage.getItem(KEY); return v === "te" || v === "en" ? v : null; } catch { return null; }
}
export function setUILang(lang: UILang) {
  try { localStorage.setItem(KEY, lang); } catch { /* storage blocked */ }
  listeners.forEach((l) => l());
}
function subscribe(fn: () => void) {
  listeners.add(fn);
  const onStorage = (e: StorageEvent) => { if (e.key === KEY) fn(); };
  window.addEventListener("storage", onStorage);
  return () => { listeners.delete(fn); window.removeEventListener("storage", onStorage); };
}

/** Current UI language: this device's choice, else the church default (Settings). */
export function useUILang(): UILang {
  const personal = useSyncExternalStore(subscribe, readPersonal, () => null);
  const s = useLiveQuery(() => db.churches.get(DEFAULT_CHURCH_ID), []);
  return personal ?? s?.uiLanguage ?? "en";
}

export function useT() {
  const lang = useUILang();
  return (key: DictKey) => translate(lang, key);
}
