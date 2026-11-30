"use client";

import { useEffect, useState } from "react";
import { Cloud, CloudOff, Loader2, TriangleAlert } from "lucide-react";
import { useT } from "@/lib/i18n";
import { startSync, subscribeSync, type SyncStatus } from "./engine";

/** Runs the church-data sync while a member is signed in. */
export function DataSync(props: { churchId: string; canEdit: boolean; canAdmin: boolean; canLive: boolean }) {
  const { churchId, canEdit, canAdmin, canLive } = props;
  useEffect(() => startSync({ churchId, canEdit, canAdmin, canLive }), [churchId, canEdit, canAdmin, canLive]);
  return null;
}

export function useSyncStatus(): SyncStatus {
  const [s, setS] = useState<SyncStatus>({ state: "idle", pending: 0, lastSynced: null });
  useEffect(() => subscribeSync(setS), []);
  return s;
}

/** Small cloud icon: saved to the church database / syncing / offline with N changes waiting. */
export function SyncBadge() {
  const t = useT();
  const s = useSyncStatus();
  const label = s.state === "offline" ? t("syncOffline").replace("{n}", String(s.pending))
    : s.state === "error" ? `${t("syncError")}: ${s.message ?? ""}`
    : s.state === "syncing" || s.pending > 0 ? t("syncing")
    : t("syncSaved");
  const Icon = s.state === "offline" ? CloudOff : s.state === "error" ? TriangleAlert : s.state === "syncing" || s.pending > 0 ? Loader2 : Cloud;
  return (
    <span className={`flex items-center gap-1 rounded-full px-2 py-1 text-xs ${s.state === "error" ? "text-red-700" : s.state === "offline" ? "text-amber-700" : "text-stone-500"}`} title={label} data-testid="sync-status" data-state={s.state} data-pending={s.pending}>
      <Icon className={`h-4 w-4 ${Icon === Loader2 ? "animate-spin" : ""}`} />
      <span className="hidden lg:inline">{s.state === "offline" && s.pending ? `${s.pending}` : ""}</span>
    </span>
  );
}
