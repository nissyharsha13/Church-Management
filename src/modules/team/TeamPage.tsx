"use client";

import { useCallback, useEffect, useState } from "react";
import { Check, Copy, Loader2, Mail, MessageCircle, Trash2, UserMinus, UserPlus } from "lucide-react";
import { useT } from "@/lib/i18n";
import { personName, useSession } from "@/lib/session";
import { Avatar } from "@/components/Avatar";
import { GRANT_FOR, MANAGED_ROLES, moduleRole, MODULE_ROLES, type ModuleRole } from "@/lib/session/roles";
import { supabase } from "@/lib/supabase/client";

interface Member { userId: string; name: string; email: string; phone: string; photoUrl: string | null; roles: string[] }
interface Invite { id: string; email: string; roles: string[]; token: string; expires_at: string }

const inviteUrl = (token: string) => `${window.location.origin}/invite/${token}`;

/**
 * Team (D-021): who can use the sermon app and with which role. Admins manage
 * everyone; planners can invite operators and viewers (the database enforces it).
 */
export function TeamPage() {
  const t = useT();
  const { session } = useSession();
  const ready = session.status === "ready" ? session : null;
  const [members, setMembers] = useState<Member[] | null>(null);
  const [invites, setInvites] = useState<Invite[]>([]);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    if (!ready) return;
    const sb = supabase();
    const churchId = ready.church.id;
    const [{ data: roleRows, error: e1 }, { data: inv, error: e2 }] = await Promise.all([
      sb.from("user_roles").select("user_id, role").eq("church_id", churchId),
      sb.from("invitations").select("id, email, roles, token, expires_at").eq("church_id", churchId).is("accepted_at", null).gt("expires_at", new Date().toISOString()).order("created_at", { ascending: false }),
    ]);
    if (e1 || e2) { setError((e1 ?? e2)!.message); return; }
    const byUser = new Map<string, string[]>();
    for (const r of roleRows ?? []) byUser.set(r.user_id, [...(byUser.get(r.user_id) ?? []), r.role]);
    const ids = [...byUser.keys()];
    // Names + photos for everyone; email and mobile only come back for the Admin (and yourself) — D-023.
    const { data: profiles } = await sb.rpc("team_profiles", { p_church: churchId });
    type Row = { user_id: string; first_name: string | null; last_name: string | null; display_name: string | null; photo_path: string | null; google_photo: string | null; email: string | null; phone: string | null };
    const person = new Map(((profiles ?? []) as Row[]).map((p) => [p.user_id, p]));
    const paths = [...person.values()].map((p) => p.photo_path).filter((x): x is string => !!x);
    const { data: signed } = paths.length ? await sb.storage.from("avatars").createSignedUrls(paths, 60 * 60 * 12) : { data: [] };
    const urlFor = new Map((signed ?? []).map((x) => [x.path, x.signedUrl]));
    setMembers(ids.map((id) => {
      const p = person.get(id);
      const name = p ? personName({ displayName: p.display_name, firstName: p.first_name, lastName: p.last_name }) : "";
      return {
        userId: id, name: name || (p?.email ?? "").split("@")[0], email: p?.email ?? "", phone: p?.phone ?? "",
        // Uploaded photo, else the Google picture, else initials.
        photoUrl: (p?.photo_path ? urlFor.get(p.photo_path) : null) ?? (p?.google_photo?.startsWith("https://") ? p.google_photo : null), roles: byUser.get(id) ?? [],
      };
    }).sort((a, b) => MODULE_ROLES.indexOf(moduleRole(a.roles)) - MODULE_ROLES.indexOf(moduleRole(b.roles)) || a.name.localeCompare(b.name)));
    setInvites((inv ?? []) as Invite[]);
  }, [ready]);

  useEffect(() => { const id = setTimeout(() => { void load(); }, 0); return () => clearTimeout(id); }, [load]);

  if (!ready) return null;
  if (!ready.can.team) return <p className="card p-6 text-sm text-stone-600">{t("notAllowed")}</p>;
  const isAdmin = ready.can.admin;
  const assignable: ModuleRole[] = isAdmin ? MODULE_ROLES : ["operator", "viewer"];

  const setRole = async (m: Member, role: ModuleRole) => {
    setError(null);
    const sb = supabase();
    const grant = GRANT_FOR[role];
    // Add the new role first (keeps at least one admin while switching), then drop the other managed roles.
    if (grant && !m.roles.includes(grant)) {
      const { error } = await sb.from("user_roles").insert({ church_id: ready.church.id, user_id: m.userId, role: grant, granted_by: ready.user.id });
      if (error) { setError(error.message); return; }
    }
    const drop = MANAGED_ROLES.filter((r) => r !== grant && m.roles.includes(r));
    if (drop.length) {
      const { error } = await sb.from("user_roles").delete().eq("church_id", ready.church.id).eq("user_id", m.userId).in("role", drop);
      if (error) setError(/super admin/i.test(error.message) ? t("keepOneAdmin") : error.message);
    }
    await load();
  };
  const remove = async (m: Member) => {
    if (!confirm(t("confirmRemoveMember").replace("{name}", m.name))) return;
    const { error } = await supabase().from("user_roles").delete().eq("church_id", ready.church.id).eq("user_id", m.userId);
    if (error) setError(/super admin/i.test(error.message) ? t("keepOneAdmin") : error.message);
    await load();
  };
  const revoke = async (i: Invite) => {
    await supabase().from("invitations").delete().eq("id", i.id);
    await load();
  };

  return (
    <div className="space-y-6" data-testid="team-page">
      <div>
        <h1 className="text-2xl font-bold">{t("team")} · {ready.church.name}</h1>
        <p className="mt-1 text-sm text-stone-500">{t("teamHint")}</p>
      </div>
      <InviteForm churchId={ready.church.id} userId={ready.user.id} churchName={ready.church.name} roles={assignable} onCreated={load} />
      {error && <p className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700" role="alert">{error}</p>}

      {invites.length > 0 && (
        <section className="space-y-2" data-testid="pending-invites">
          <h2 className="label">{t("pendingInvites")} · {invites.length}</h2>
          {invites.map((i) => (
            <div key={i.id} className="card flex flex-wrap items-center gap-3 p-3" data-testid="invite-row">
              <div className="min-w-0 flex-1">
                <div className="truncate font-medium">{i.email}</div>
                <div className="text-xs text-stone-500">{t(`role_${moduleRole(i.roles)}`)} · {t("expires")} {new Date(i.expires_at).toLocaleDateString()}</div>
              </div>
              <ShareInvite email={i.email} token={i.token} churchName={ready.church.name} />
              <button className="btn-ghost px-2 text-red-600" onClick={() => revoke(i)} title={t("revoke")} aria-label={t("revoke")}><Trash2 className="h-4 w-4" /></button>
            </div>
          ))}
        </section>
      )}

      <section className="space-y-2" data-testid="members">
        <h2 className="label">{t("members")} · {members?.length ?? "…"}</h2>
        {!members && <Loader2 className="h-5 w-5 animate-spin text-gold-500" />}
        {members?.map((m) => {
          const role = moduleRole(m.roles);
          const others = m.roles.filter((r) => !MANAGED_ROLES.includes(r as never) && r !== "member");
          const me = m.userId === ready.user.id;
          return (
            <div key={m.userId} className="card flex flex-wrap items-center gap-3 p-3" data-testid="member-row" data-email={m.email}>
              <Avatar name={m.name} email={m.email} url={m.photoUrl} size={40} />
              <div className="min-w-0 flex-1">
                <div className="truncate font-medium" data-testid="member-name">{m.name || t("teamMember")}{me && <span className="ml-1 text-xs text-stone-500">({t("you")})</span>}</div>
                <div className="truncate text-xs text-stone-500" data-testid="member-contact">{[m.email, m.phone].filter(Boolean).join(" · ")}{others.length > 0 && <> · {t("otherRoles")}: {others.join(", ")}</>}</div>
              </div>
              {isAdmin && !me ? (
                <select className="rounded-lg border border-stone-300 bg-surface px-2 py-1.5 text-sm" value={role} onChange={(e) => setRole(m, e.target.value as ModuleRole)} aria-label={`${t("role")}: ${m.name}`} data-testid="member-role">
                  {MODULE_ROLES.map((r) => <option key={r} value={r}>{t(`role_${r}`)}</option>)}
                </select>
              ) : (
                <span className="rounded-full bg-gold-100 px-2.5 py-1 text-xs font-semibold text-gold-900">{t(`role_${role}`)}</span>
              )}
              {isAdmin && !me && <button className="btn-ghost px-2 text-red-600" onClick={() => remove(m)} title={t("removeFromTeam")} aria-label={t("removeFromTeam")} data-testid="member-remove"><UserMinus className="h-4 w-4" /></button>}
            </div>
          );
        })}
      </section>
    </div>
  );
}

function InviteForm({ churchId, userId, churchName, roles, onCreated }: { churchId: string; userId: string; churchName: string; roles: ModuleRole[]; onCreated: () => void }) {
  const t = useT();
  const [email, setEmail] = useState("");
  const [role, setRole] = useState<ModuleRole>(roles.includes("editor") ? "editor" : "operator");
  const [busy, setBusy] = useState(false);
  const [created, setCreated] = useState<{ email: string; token: string } | null>(null);
  const [error, setError] = useState<string | null>(null);
  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true); setError(null); setCreated(null);
    const grant = GRANT_FOR[role];
    const { data, error } = await supabase().from("invitations")
      .insert({ church_id: churchId, email: email.trim().toLowerCase(), roles: grant ? [grant, "member"] : ["member"], invited_by: userId })
      .select("token").single();
    setBusy(false);
    if (error) { setError(error.message); return; }
    setCreated({ email: email.trim().toLowerCase(), token: data.token as string });
    setEmail("");
    onCreated();
  };
  return (
    <section className="card space-y-3 p-5" data-testid="invite-form">
      <h2 className="flex items-center gap-2 font-semibold"><UserPlus className="h-4 w-4" />{t("inviteMember")}</h2>
      <form onSubmit={submit} className="grid grid-cols-1 gap-3 sm:grid-cols-[1fr_auto_auto] sm:items-end">
        <div><label className="label" htmlFor="invite-email">{t("email")}</label><input id="invite-email" type="email" className="input" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="name@gmail.com" required /></div>
        <div>
          <label className="label" htmlFor="invite-role">{t("role")}</label>
          <select id="invite-role" className="input" value={role} onChange={(e) => setRole(e.target.value as ModuleRole)}>
            {roles.map((r) => <option key={r} value={r}>{t(`role_${r}`)}</option>)}
          </select>
        </div>
        <button className="btn-primary" disabled={busy} data-testid="invite-send">{busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <UserPlus className="h-4 w-4" />}{t("sendInvite")}</button>
      </form>
      <p className="text-xs text-stone-500">{t(`roleHint_${role}`)}</p>
      {error && <p className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700" role="alert">{error}</p>}
      {created && (
        <div className="space-y-2 rounded-lg bg-emerald-50 p-3 text-sm text-emerald-900" data-testid="invite-created">
          <p>{t("inviteCreated").replace("{email}", created.email)}</p>
          <ShareInvite email={created.email} token={created.token} churchName={churchName} />
        </div>
      )}
    </section>
  );
}

/** Copy the link, or send it by WhatsApp or the admin's own email app (no email server needed). */
function ShareInvite({ email, token, churchName }: { email: string; token: string; churchName: string }) {
  const t = useT();
  const [copied, setCopied] = useState(false);
  const url = inviteUrl(token);
  const text = `${churchName}: you're invited to the church team app. Open this link and sign in with ${email}: ${url}`;
  return (
    <span className="flex flex-wrap items-center gap-1.5">
      <button type="button" className="btn-secondary px-2.5 py-1 text-xs" data-testid="invite-copy" data-url={url}
        onClick={async () => { await navigator.clipboard.writeText(url).catch(() => {}); setCopied(true); setTimeout(() => setCopied(false), 1500); }}>
        {copied ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}{copied ? t("copied") : t("copyLink")}
      </button>
      <a className="btn-secondary px-2.5 py-1 text-xs" href={`https://wa.me/?text=${encodeURIComponent(text)}`} target="_blank" rel="noreferrer"><MessageCircle className="h-3.5 w-3.5" />{t("shareWhatsApp")}</a>
      <a className="btn-secondary px-2.5 py-1 text-xs" href={`mailto:${encodeURIComponent(email)}?subject=${encodeURIComponent(`${churchName} — church team invitation`)}&body=${encodeURIComponent(text)}`}><Mail className="h-3.5 w-3.5" />{t("emailInvite")}</a>
    </span>
  );
}
