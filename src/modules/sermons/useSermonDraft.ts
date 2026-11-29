"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { useLiveQuery } from "dexie-react-hooks";
import { db } from "@/lib/db";
import { saveSermon } from "./repo";
import type { Sermon } from "./types";

/**
 * A sermon being worked on: edits are local and autosaved (debounced) to
 * IndexedDB. Changes saved elsewhere (another tab adding a video during the
 * service) come in live whenever this page has no unsaved edits of its own.
 */
export function useSermonDraft(id: string) {
  const [sermon, setSermon] = useState<Sermon | null | undefined>(undefined);
  const [saved, setSaved] = useState(true);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const latest = useRef<Sermon | null>(null);
  const stored = useLiveQuery(async () => (await db.sermons.get(id)) ?? null, [id]);

  useEffect(() => {
    if (stored === undefined || timer.current) return; // loading, or local edits pending
    setSermon(stored);
  }, [stored]);

  const flush = useCallback(async () => {
    if (timer.current) clearTimeout(timer.current);
    timer.current = null;
    if (latest.current) {
      await saveSermon(latest.current);
      setSaved(true);
    }
  }, []);

  const update = useCallback((fn: (s: Sermon) => Sermon) => {
    setSermon((prev) => {
      if (!prev) return prev;
      const next = fn(prev);
      latest.current = next;
      return next;
    });
    setSaved(false);
    if (timer.current) clearTimeout(timer.current);
    timer.current = setTimeout(flush, 600);
  }, [flush]);

  // Save pending edits when leaving the page.
  useEffect(() => () => { void flush(); }, [flush]);

  return { sermon, update, saved, flush };
}
