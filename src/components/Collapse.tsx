"use client";

import { useCallback, useEffect, useState } from "react";
import { ChevronDown } from "lucide-react";

/** Open/closed state of a console panel, remembered on this computer. */
export function useCollapsed(id: string): [boolean, () => void] {
  const [collapsed, setCollapsed] = useState(false);
  useEffect(() => {
    // localStorage is client-only: read it after hydration.
    const t = setTimeout(() => { try { setCollapsed(localStorage.getItem(`collapsed:${id}`) === "1"); } catch { /* storage blocked */ } }, 0);
    return () => clearTimeout(t);
  }, [id]);
  const toggle = useCallback(() => setCollapsed((v) => {
    try { localStorage.setItem(`collapsed:${id}`, v ? "0" : "1"); } catch { /* storage blocked */ }
    return !v;
  }), [id]);
  return [collapsed, toggle];
}

/** Panel title that collapses / expands the panel. */
export function CollapseToggle({ collapsed, onToggle, children, testId }: { collapsed: boolean; onToggle: () => void; children: React.ReactNode; testId?: string }) {
  return (
    <button type="button" onClick={onToggle} aria-expanded={!collapsed} data-testid={testId}
      className="-mx-1 flex items-center gap-2 rounded px-1 font-semibold uppercase tracking-wide hover:text-slate-200">
      <ChevronDown className={`h-3.5 w-3.5 shrink-0 transition-transform ${collapsed ? "-rotate-90" : ""}`} aria-hidden />
      {children}
    </button>
  );
}
