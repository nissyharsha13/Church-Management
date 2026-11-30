"use client";

import type { Transaction } from "dexie";
import { db, DEFAULT_CHURCH_ID, type OutboxEntry, type SyncedTable } from "@/lib/db";
import { supabase } from "@/lib/supabase/client";

/**
 * Offline-first sync with the church database (D-021).
 *
 * The app keeps reading and writing the local IndexedDB (fast, works with no
 * internet). Every local change is queued in `outbox` and pushed when online;
 * changes from other devices arrive by realtime and catch-up pulls. Conflicts:
 * the last write wins (local changes that are still queued are kept).
 * Local records keep churchId "default"; remote rows carry the real church id.
 */

const REMOTE: Record<SyncedTable, string> = {
  sermons: "sermons", media: "sermon_media", notices: "notices", sessions: "sermon_sessions", churches: "sermon_settings",
};
const PULLED: SyncedTable[] = ["sermons", "media", "notices", "churches"];
const SETTINGS_ID = DEFAULT_CHURCH_ID;
const BUCKET = "sermon-media";

export interface SyncStatus { state: "idle" | "syncing" | "offline" | "error"; pending: number; lastSynced: number | null; message?: string }
let status: SyncStatus = { state: "idle", pending: 0, lastSynced: null };
const listeners = new Set<(s: SyncStatus) => void>();
function setStatus(patch: Partial<SyncStatus>) { status = { ...status, ...patch }; listeners.forEach((l) => l(status)); }
export function subscribeSync(fn: (s: SyncStatus) => void) { listeners.add(fn); fn(status); return () => { listeners.delete(fn); }; }

const ls = {
  get(k: string) { try { return localStorage.getItem(k); } catch { return null; } },
  set(k: string, v: string) { try { localStorage.setItem(k, v); } catch { /* ignore */ } },
  del(k: string) { try { localStorage.removeItem(k); } catch { /* ignore */ } },
};
/** The church this device's local data belongs to (also read by the screen window for media files). */
export const CHURCH_KEY = "sync:church";

// ---------- capture local changes (Dexie hooks) ----------
type RemoteTx = Transaction & { __remote?: boolean };
let hooked = false;
let kick: () => void = () => {};

function enqueue(table: SyncedTable, id: string, op: OutboxEntry["op"]) {
  if (table === "churches" && id !== SETTINGS_ID) return;
  const at = Date.now();
  // On a fresh task, fully outside the writing transaction's context (the hook runs inside it;
  // anything chained from there would be bound to that transaction after it has finished).
  setTimeout(() => {
    db.outbox.put({ key: `${table}:${id}`, table, id, op, at })
      .then(() => kick())
      .catch((e) => console.error("sync: could not queue change", e));
  }, 0);
}

function installHooks() {
  if (hooked) return;
  hooked = true;
  for (const table of Object.keys(REMOTE) as SyncedTable[]) {
    const t = db.table(table);
    t.hook("creating", function (primKey, obj, tx) {
      if ((tx as RemoteTx).__remote) return;
      const id = String(primKey ?? (obj as { id?: string }).id);
      this.onsuccess = () => enqueue(table, id, "put");
    });
    t.hook("updating", function (_mods, primKey, _obj, tx) {
      if ((tx as RemoteTx).__remote) return;
      this.onsuccess = () => enqueue(table, String(primKey), "put");
    });
    t.hook("deleting", function (primKey, _obj, tx) {
      if ((tx as RemoteTx).__remote) return;
      this.onsuccess = () => enqueue(table, String(primKey), "delete");
    });
  }
}

/** Apply remote rows locally without queueing them back. */
async function applyRemote(table: SyncedTable, rows: { id: string; data: unknown; deleted_at: string | null }[]) {
  if (!rows.length) return;
  const pending = new Set((await db.outbox.where("key").startsWith(`${table}:`).toArray()).map((e) => e.id));
  await db.transaction("rw", db.table(table), (tx) => {
    (tx as RemoteTx).__remote = true;
    const t = db.table(table);
    for (const r of rows) {
      const id = table === "churches" ? SETTINGS_ID : r.id;
      if (pending.has(id)) continue; // a newer local change is on its way up
      if (r.deleted_at) void t.delete(id);
      else void t.put({ ...(r.data as object), id, ...(table === "churches" ? {} : { churchId: DEFAULT_CHURCH_ID }) });
    }
  });
}

// ---------- engine ----------
export interface SyncOptions { churchId: string; canEdit: boolean; canAdmin: boolean; canLive: boolean }
let running: { stop: () => void } | null = null;

export function startSync(opts: SyncOptions): () => void {
  running?.stop();
  installHooks();
  const sb = supabase();
  const { churchId } = opts;
  const sinceKey = (t: SyncedTable) => `sync:${churchId}:since:${t}`;
  let stopped = false;
  let busy = false;
  let again = false;

  const allowed = (table: SyncedTable) =>
    table === "churches" ? opts.canAdmin : table === "sessions" ? opts.canLive : opts.canEdit;

  async function prepareDevice() {
    const prev = ls.get(CHURCH_KEY);
    if (prev && prev !== churchId) {
      // This device held another church's data: start clean (unsent changes would go to the wrong church).
      await db.transaction("rw", [db.sermons, db.media, db.notices, db.sessions, db.churches, db.outbox], async (tx) => {
        (tx as RemoteTx).__remote = true;
        await Promise.all([db.sermons.clear(), db.media.clear(), db.notices.clear(), db.sessions.clear(), db.churches.clear(), db.outbox.clear()]);
      });
      for (const t of PULLED) ls.del(`sync:${prev}:since:${t}`);
    }
    ls.set(CHURCH_KEY, churchId);
  }

  async function pull(table: SyncedTable): Promise<Set<string>> {
    const seen = new Set<string>();
    let since = ls.get(sinceKey(table));
    for (;;) {
      let q = sb.from(REMOTE[table]).select(table === "churches" ? "church_id, data, updated_at" : "id, data, deleted_at, updated_at").eq("church_id", churchId)
        .order("updated_at", { ascending: true }).limit(500);
      if (since) q = q.gt("updated_at", since);
      const { data, error } = await q;
      if (error) throw error;
      const rows = (data ?? []) as unknown as { id?: string; church_id?: string; data: unknown; deleted_at?: string | null; updated_at: string }[];
      await applyRemote(table, rows.map((r) => ({ id: r.id ?? SETTINGS_ID, data: r.data, deleted_at: r.deleted_at ?? null })));
      rows.forEach((r) => seen.add(r.id ?? SETTINGS_ID));
      if (rows.length) { since = rows[rows.length - 1].updated_at; ls.set(sinceKey(table), since); }
      if (rows.length < 500) break;
    }
    return seen;
  }

  /** First sync on this device: upload what exists only here (e.g. sermons planned before sign-in existed). */
  async function seedOnce(remoteIds: Record<string, Set<string>>) {
    const flag = `sync:${churchId}:seeded`;
    if (ls.get(flag)) return;
    for (const table of ["sermons", "media", "notices"] as SyncedTable[]) {
      if (!allowed(table)) continue;
      const ids = (await db.table(table).toCollection().primaryKeys()) as string[];
      const local = ids.filter((id) => !remoteIds[table]?.has(id));
      await db.outbox.bulkPut(local.map((id) => ({ key: `${table}:${id}`, table, id, op: "put" as const, at: Date.now() })));
    }
    if (allowed("churches") && !remoteIds.churches?.size && (await db.churches.get(SETTINGS_ID))) {
      await db.outbox.put({ key: `churches:${SETTINGS_ID}`, table: "churches", id: SETTINGS_ID, op: "put", at: Date.now() });
    }
    ls.set(flag, "1");
  }

  async function uploadFile(fileId: string): Promise<string | null> {
    const path = `${churchId}/${fileId}`;
    if (ls.get(`sync:uploaded:${path}`)) return path;
    const f = await db.mediaFiles.get(fileId);
    if (!f) return null;
    const { error } = await sb.storage.from(BUCKET).upload(path, f.blob, { upsert: true, contentType: f.blob.type || undefined });
    if (error) throw error;
    ls.set(`sync:uploaded:${path}`, "1");
    return path;
  }

  async function push() {
    const entries = await db.outbox.orderBy("at").toArray();
    setStatus({ pending: entries.length });
    for (const e of entries) {
      if (stopped) return;
      if (!allowed(e.table)) { await db.outbox.delete(e.key); continue; } // not this role's to change
      const remote = REMOTE[e.table];
      let error: { code?: string; message: string } | null = null;
      const rec = e.op === "put" ? await db.table(e.table).get(e.id) : null;
      if (e.table === "churches") {
        if (rec) ({ error } = await sb.from(remote).upsert({ church_id: churchId, data: rec }));
      } else if (!rec) {
        ({ error } = await sb.from(remote).update({ deleted_at: new Date().toISOString() }).eq("id", e.id).eq("church_id", churchId));
      } else {
        const row: Record<string, unknown> = { id: e.id, church_id: churchId, data: rec, deleted_at: null };
        if (e.table === "sessions") row.sermon_id = (rec as { sermonId?: string }).sermonId ?? null;
        if (e.table === "media" && (rec as { fileId?: string }).fileId) row.file_path = await uploadFile((rec as { fileId: string }).fileId);
        ({ error } = await sb.from(remote).upsert(row));
      }
      if (error) {
        if (error.code === "42501" || /row-level security|permission/i.test(error.message)) { await db.outbox.delete(e.key); continue; }
        throw error;
      }
      // Remove only if no newer change was queued meanwhile.
      await db.transaction("rw", db.outbox, async () => {
        const cur = await db.outbox.get(e.key);
        if (cur && cur.at === e.at) await db.outbox.delete(e.key);
      });
    }
    setStatus({ pending: await db.outbox.count() });
  }

  async function cycle(full = false) {
    if (stopped) return;
    if (busy) { again = true; return; }
    busy = true;
    try {
      if (typeof navigator !== "undefined" && !navigator.onLine) { setStatus({ state: "offline", pending: await db.outbox.count() }); return; }
      setStatus({ state: "syncing" });
      if (full) {
        const remoteIds: Record<string, Set<string>> = {};
        for (const t of PULLED) remoteIds[t] = await pull(t);
        await seedOnce(remoteIds);
      }
      await push();
      setStatus({ state: "idle", lastSynced: Date.now(), message: undefined });
    } catch (e) {
      console.error("sync:", e);
      setStatus({ state: navigator.onLine ? "error" : "offline", message: (e as Error).message, pending: await db.outbox.count() });
    } finally {
      busy = false;
      if (again && !stopped) { again = false; void cycle(); }
    }
  }

  kick = () => { setStatus({ pending: status.pending + 1 }); void cycle(); };

  // Realtime: changes from other devices.
  const channel = sb.channel(`church-${churchId}`);
  for (const t of PULLED) {
    channel.on("postgres_changes", { event: "*", schema: "public", table: REMOTE[t], filter: `church_id=eq.${churchId}` }, (payload) => {
      const r = (payload.eventType === "DELETE" ? { ...payload.old, deleted_at: new Date().toISOString() } : payload.new) as { id?: string; data: unknown; deleted_at?: string | null; updated_at?: string };
      if (r.updated_at) ls.set(sinceKey(t), r.updated_at > (ls.get(sinceKey(t)) ?? "") ? r.updated_at : ls.get(sinceKey(t))!);
      void applyRemote(t, [{ id: r.id ?? SETTINGS_ID, data: r.data, deleted_at: r.deleted_at ?? null }]);
    });
  }
  channel.subscribe();

  const onOnline = () => void cycle(true);
  window.addEventListener("online", onOnline);
  const timer = setInterval(() => void cycle(true), 60_000);
  void prepareDevice().then(() => cycle(true));

  const stop = () => {
    stopped = true;
    clearInterval(timer);
    window.removeEventListener("online", onOnline);
    void sb.removeChannel(channel);
    kick = () => {};
  };
  running = { stop };
  return stop;
}

/**
 * A media file's bytes: from this device, or downloaded once from the church's
 * storage (e.g. a video uploaded on another computer) and kept for offline use.
 */
export async function getMediaBlob(fileId: string): Promise<Blob | null> {
  const local = await db.mediaFiles.get(fileId);
  if (local) return local.blob;
  const churchId = ls.get(CHURCH_KEY);
  if (!churchId) return null;
  const { data, error } = await supabase().storage.from(BUCKET).download(`${churchId}/${fileId}`);
  if (error || !data) return null;
  await db.mediaFiles.put({ id: fileId, blob: data });
  return data;
}
