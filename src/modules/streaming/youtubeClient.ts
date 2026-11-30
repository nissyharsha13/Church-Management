"use client";

import { CHURCH_KEY } from "@/lib/sync/engine";

/** Browser-side calls to our /api/youtube routes. The connection belongs to the church (D-022). */
export interface YouTubeStatus {
  configured: boolean;
  connected: boolean;
  channel: { id: string; title: string; thumbnail: string; url: string } | null;
  /** Admin: may connect / disconnect the church's channel */
  canManage?: boolean;
  /** May stream through it (Admin, Planner/Editor, Operator) */
  canUse?: boolean;
}
export interface BroadcastStatus {
  id: string;
  title: string;
  lifeCycleStatus: string;
  privacy: string;
  scheduledStart: string | null;
  actualStart: string | null;
  actualEnd: string | null;
  autoStart: boolean;
  streamStatus: string;
  health: string;
  viewers: number | null;
}
export interface Ingest {
  streamId: string;
  server: string;
  rtmpsServer: string;
  key: string;
}

export class ApiError extends Error {
  constructor(message: string, public code: string, public status: number) {
    super(message);
  }
}

async function call<T>(path: string, init?: { method?: string; body?: unknown }): Promise<T> {
  let church = "";
  try { church = localStorage.getItem(CHURCH_KEY) ?? ""; } catch { /* ignore */ }
  const res = await fetch(`/api/youtube/${path}`, {
    method: init?.method ?? "GET",
    headers: { ...(init?.body ? { "content-type": "application/json" } : {}), ...(church ? { "x-church-id": church } : {}) },
    body: init?.body ? JSON.stringify(init.body) : undefined,
    cache: "no-store",
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new ApiError(data.message || data.error || `HTTP ${res.status}`, data.error || "error", res.status);
  return data as T;
}

export const youtube = {
  status: () => call<YouTubeStatus>("status"),
  disconnect: () => call<{ ok: true }>("disconnect", { method: "POST" }),
  ingest: () => call<Ingest>("stream-key", { method: "POST" }),
  createBroadcast: (body: { title: string; description: string; scheduledStart: string; privacy: string; autoStart: boolean }) =>
    call<{ id: string; url: string; studioUrl: string; privacy: "public" | "unlisted" | "private"; scheduledStart: string }>("broadcasts", { method: "POST", body }),
  broadcast: (id: string) => call<BroadcastStatus>(`broadcasts/${encodeURIComponent(id)}`),
  transition: (id: string, to: "live" | "complete") => call<{ ok: true }>(`broadcasts/${encodeURIComponent(id)}/transition`, { method: "POST", body: { to } }),
  chapters: (id: string, lines: string[]) => call<{ ok: true }>(`broadcasts/${encodeURIComponent(id)}/chapters`, { method: "POST", body: { lines } }),
};

/** Human message for the codes our routes return. */
export function explain(e: unknown): string {
  const code = e instanceof ApiError ? e.code : "";
  switch (code) {
    case "not_configured": return "YouTube isn't set up yet. The Admin does a one-time Google setup: Settings → Live streaming → How to set it up.";
    case "not_connected": return "The church's YouTube channel isn't connected yet. The Admin connects it once in Settings → Live streaming.";
    case "reconnect": return "YouTube sign-in expired. The Admin reconnects the channel in Settings → Live streaming.";
    case "forbidden": return "Your role can't use the church's YouTube connection.";
    case "admin_only": return "Only the Admin can connect or disconnect YouTube.";
    case "live_not_enabled": return "Live streaming isn't enabled on this YouTube channel yet (YouTube Studio → Go live; it can take 24 hours).";
    case "quota": return "YouTube's daily API limit was reached. Try again tomorrow or manage the stream in YouTube Studio.";
    case "no_signal": return (e as Error).message;
    default: return (e as Error)?.message || "Something went wrong talking to YouTube.";
  }
}
