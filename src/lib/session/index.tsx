"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from "react";
import { supabase } from "@/lib/supabase/client";
import { moduleRole, permissionsFor, type ModuleRole, type Permissions } from "./roles";

export interface SessionUser {
  id: string;
  email: string;
  emailVerified: boolean;
  /** Shown in the header and to the team: display name, else first + last name, else from the email. */
  name: string;
  firstName: string;
  lastName: string;
  displayName: string;
  /** Saved on the profile; SMS verification comes later (D-023). */
  phone: string;
  phoneVerified: boolean;
  /** Storage path of an uploaded photo (private "avatars" bucket) */
  photoPath: string;
  /** Google profile picture (from the Google sign-in, not editable), the default when nothing was uploaded */
  googlePhoto: string | null;
  /** What to show: the uploaded photo, else the Google picture, else null (initials) */
  photoUrl: string | null;
  hasPassword: boolean;
}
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
  const meta = user.user_metadata ?? {};
  const u: SessionUser = {
    id: user.id,
    email: user.email ?? "",
    emailVerified: !!user.email_confirmed_at,
    name: "",
    firstName: (meta.full_name as string | undefined)?.split(" ")[0] ?? "",
    lastName: (meta.full_name as string | undefined)?.split(" ").slice(1).join(" ") ?? "",
    displayName: "",
    phone: "",
    phoneVerified: !!user.phone_confirmed_at,
    photoPath: "",
    googlePhoto: googlePicture(user.identities),
    photoUrl: null,
    hasPassword: (user.identities ?? []).some((i) => i.provider === "email") && !!meta.password_set,
  };
  const { data: rows, error } = await sb.from("user_roles").select("church_id, role").eq("user_id", user.id);
  if (error) throw error;
  if (!rows?.length) return { status: "no-access", user: u };
  const churchIds = [...new Set(rows.map((r) => r.church_id as string))];
  let preferred: string | null = null;
  try { preferred = localStorage.getItem(CHURCH_KEY); } catch { /* ignore */ }
  const churchId = churchIds.includes(preferred ?? "") ? preferred! : churchIds[0];
  const [{ data: church }, { data: me }] = await Promise.all([
    sb.from("churches").select("id, name").eq("id", churchId).maybeSingle(),
    sb.from("people").select("first_name, last_name, preferred_name, phone, photo_path").eq("church_id", churchId).eq("user_id", user.id).maybeSingle(),
  ]);
  if (me) {
    u.firstName = me.first_name ?? u.firstName;
    u.lastName = me.last_name ?? "";
    u.displayName = me.preferred_name ?? "";
    u.phone = me.phone ?? "";
    u.photoPath = me.photo_path ?? "";
    if (u.photoPath) u.photoUrl = await photoUrl(u.photoPath);
  }
  if (!u.photoUrl) u.photoUrl = u.googlePhoto;
  u.name = personName(u) || u.email.split("@")[0];
  const roles = rows.filter((r) => r.church_id === churchId).map((r) => r.role as string);
  return { status: "ready", user: u, church: { id: churchId, name: church?.name ?? "" }, roles, role: moduleRole(roles), can: permissionsFor(roles) };
}

/** Display name, else first + last name. */
export function personName(p: { displayName?: string | null; firstName?: string | null; lastName?: string | null }) {
  return (p.displayName || [p.firstName, p.lastName].filter(Boolean).join(" ")).trim();
}

/** The picture Supabase got from Google at sign-in (identity data, which the member can't edit). */
function googlePicture(identities: { provider: string; identity_data?: Record<string, unknown> | null }[] | undefined): string | null {
  const g = identities?.find((i) => i.provider === "google")?.identity_data;
  const url = (g?.avatar_url ?? g?.picture) as string | undefined;
  return url && /^https:\/\//.test(url) ? url : null;
}

/** A short-lived link to a profile photo in the private "avatars" bucket. */
export async function photoUrl(path: string): Promise<string | null> {
  const { data } = await supabase().storage.from("avatars").createSignedUrl(path, 60 * 60 * 12);
  return data?.signedUrl ?? null;
}

/** Who is signed in, which church, and what they may do. */
export function SessionProvider({ children }: { children: React.ReactNode }) {
  const [session, setSession] = useState<SessionState>({ status: "loading" });
  // Loads can overlap (sign-in events, a save that reloads); only the latest one may update the screen.
  const latest = useRef(0);
  // While signing out we go to /login ourselves; don't also let the "signed out" state redirect
  // (two navigations at once cancel each other).
  const leaving = useRef(false);
  const reload = useCallback(async () => {
    if (leaving.current) return;
    const id = ++latest.current;
    try {
      const next = await load();
      if (id === latest.current) setSession(next);
    } catch { /* offline: keep the last known session */ }
  }, []);
  useEffect(() => {
    const id = setTimeout(() => { void reload(); }, 0);
    const { data: sub } = supabase().auth.onAuthStateChange((event) => {
      if (event === "SIGNED_IN" || event === "SIGNED_OUT" || event === "USER_UPDATED") void reload();
    });
    return () => { clearTimeout(id); sub.subscription.unsubscribe(); };
  }, [reload]);
  const signOut = useCallback(async () => {
    leaving.current = true;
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
  return session.status === "ready" ? session.can : { admin: false, edit: false, live: false, team: false, website: false, publish: false, prayer: false };
}
