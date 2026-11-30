"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import { supabase } from "@/lib/supabase/client";
import { moduleRole, permissionsFor, type ModuleRole, type Permissions } from "./roles";

export interface SessionUser { id: string; email: string; name: string; hasPassword: boolean }
export interface SessionChurch { id: string; name: string }

export type SessionState =
  | { status: "loading" }
  | { status: "signed-out" }
  /** Signed in, but not on any church team (yet). */
  | { status: "no-access"; user: SessionUser }
  | { status: "ready"; user: SessionUser; church: SessionChurch; roles: string[]; role: ModuleRole; can: Permissions };

interface Ctx { session: SessionState; reload: () => Promise<void>; signOut: () => Promise<void> }
const SessionContext = createContext<Ctx>({ session: { status: "loading" }, reload: async () => {}, signOut: async () => {} });

const CHURCH_KEY = "session:church";

async function load(): Promise<SessionState> {
  const sb = supabase();
  const { data: { user } } = await sb.auth.getUser();
  if (!user) return { status: "signed-out" };
  const u: SessionUser = {
    id: user.id,
    email: user.email ?? "",
    name: (user.user_metadata?.full_name as string | undefined) ?? (user.email ?? "").split("@")[0],
    hasPassword: (user.identities ?? []).some((i) => i.provider === "email") && !!user.user_metadata?.password_set,
  };
  const { data: rows, error } = await sb.from("user_roles").select("church_id, role").eq("user_id", user.id);
  if (error) throw error;
  if (!rows?.length) return { status: "no-access", user: u };
  const churchIds = [...new Set(rows.map((r) => r.church_id as string))];
  let preferred: string | null = null;
  try { preferred = localStorage.getItem(CHURCH_KEY); } catch { /* ignore */ }
  const churchId = churchIds.includes(preferred ?? "") ? preferred! : churchIds[0];
  const { data: church } = await sb.from("churches").select("id, name").eq("id", churchId).maybeSingle();
  const roles = rows.filter((r) => r.church_id === churchId).map((r) => r.role as string);
  return { status: "ready", user: u, church: { id: churchId, name: church?.name ?? "" }, roles, role: moduleRole(roles), can: permissionsFor(roles) };
}

/** Who is signed in, which church, and what they may do. */
export function SessionProvider({ children }: { children: React.ReactNode }) {
  const [session, setSession] = useState<SessionState>({ status: "loading" });
  const reload = useCallback(async () => {
    try { setSession(await load()); } catch { /* offline: keep the last known session */ }
  }, []);
  useEffect(() => {
    const id = setTimeout(() => { void reload(); }, 0);
    const { data: sub } = supabase().auth.onAuthStateChange((event) => {
      if (event === "SIGNED_IN" || event === "SIGNED_OUT" || event === "USER_UPDATED") void reload();
    });
    return () => { clearTimeout(id); sub.subscription.unsubscribe(); };
  }, [reload]);
  const signOut = useCallback(async () => {
    await supabase().auth.signOut();
    // Full reload on purpose after an auth change (drops cached pages).
    // eslint-disable-next-line @next/next/no-location-assign-relative-destination
    window.location.assign("/login");
  }, []);
  const value = useMemo(() => ({ session, reload, signOut }), [session, reload, signOut]);
  return <SessionContext value={value}>{children}</SessionContext>;
}

export function useSession() {
  return useContext(SessionContext);
}

/** Permissions of the signed-in member (all false until the session is ready). */
export function useCan(): Permissions {
  const { session } = useSession();
  return session.status === "ready" ? session.can : { admin: false, edit: false, live: false, team: false };
}
