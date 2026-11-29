"use client";

import { createContext, useContext } from "react";
import { useLiveQuery } from "dexie-react-hooks";
import { db, DEFAULT_CHURCH_ID, DEFAULT_SETTINGS, withDefaults, type ChurchSettings } from "@/lib/db";

/**
 * Overrides the stored profile for screens that can't read this computer's
 * database (the presentation inside OBS gets it from the console instead).
 */
export const ChurchOverride = createContext<ChurchSettings | null>(null);

/** Live church profile (merged with defaults). Returns defaults until IndexedDB answers. */
export function useChurch(): ChurchSettings {
  const override = useContext(ChurchOverride);
  const stored = useLiveQuery(() => (override ? undefined : db.churches.get(DEFAULT_CHURCH_ID)), [override]);
  if (override) return override;
  return stored === undefined ? DEFAULT_SETTINGS : withDefaults(stored);
}

export const DEFAULT_EMBLEM = "/branding/divine-church-emblem.svg";
