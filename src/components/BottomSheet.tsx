"use client";

import { useEffect } from "react";
import { X } from "lucide-react";
import { useT } from "@/lib/i18n";

/**
 * A panel that slides up from the bottom on phones (D-025), e.g. the Screens / OBS / YouTube panel
 * of the sermon page. Tap outside, press Esc or the × to close. Respects the phone's home-bar area.
 */
export function BottomSheet({ open, onClose, title, dark = false, children, testId }: {
  open: boolean; onClose: () => void; title: string; dark?: boolean; children: React.ReactNode; testId?: string;
}) {
  const t = useT();
  useEffect(() => {
    if (!open) return;
    // Capture phase: Esc closes the sheet and doesn't also reach the console's shortcuts.
    const onKey = (e: KeyboardEvent) => { if (e.key === "Escape") { e.stopPropagation(); onClose(); } };
    window.addEventListener("keydown", onKey, true);
    return () => window.removeEventListener("keydown", onKey, true);
  }, [open, onClose]);
  if (!open) return null;
  return (
    <div className="fixed inset-0 z-40 flex items-end bg-black/50" onClick={onClose}>
      <div role="dialog" aria-modal="true" aria-label={title} data-testid={testId}
        className={`flex max-h-[88dvh] w-full flex-col rounded-t-2xl pb-[env(safe-area-inset-bottom)] shadow-2xl ${dark ? "theme-fixed bg-slate-900 text-slate-100" : "bg-surface text-stone-900"}`}
        onClick={(e) => e.stopPropagation()}>
        <div className={`flex shrink-0 items-center gap-2 border-b px-4 py-2 ${dark ? "border-slate-800" : "border-stone-200"}`}>
          <span className={`absolute left-1/2 top-1.5 h-1 w-10 -translate-x-1/2 rounded-full ${dark ? "bg-slate-700" : "bg-stone-300"}`} aria-hidden />
          <span className="flex-1 pt-1 text-sm font-semibold">{title}</span>
          <button className={`-mr-2 flex h-10 w-10 items-center justify-center rounded-full ${dark ? "hover:bg-slate-800" : "hover:bg-stone-100"}`} onClick={onClose} aria-label={t("close")} data-testid="sheet-close">
            <X className="h-5 w-5" />
          </button>
        </div>
        <div className="min-h-0 flex-1 overflow-y-auto">{children}</div>
      </div>
    </div>
  );
}
