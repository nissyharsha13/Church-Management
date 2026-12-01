"use client";

import { useCallback, useEffect, useState } from "react";
import QRCode from "qrcode";
import { Check, Copy, Download, Loader2, Mail, MessageCircle, QrCode, Trash2, UserMinus, UserPlus } from "lucide-react";
import { useT } from "@/lib/i18n";
import { personName, useSession } from "@/lib/session";
import { Avatar } from "@/components/Avatar";
import { GRANT_FOR, MANAGED_ROLES, moduleRole, MODULE_ROLES, WEBSITE_GRANT, WEBSITE_ROLES, websiteRole, type ModuleRole, type WebsiteRole } from "@/lib/session/roles";
import { supabase } from "@/lib/supabase/client";

interface Member { userId: string; name: string; email: string; phone: string; photoUrl: string | null; roles: string[] }
interface Invite { id: string; email: string | null; label: string | null; open: boolean; roles: string[]; token: string; expires_at: string }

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
      sb.from("invitations").select("id, email, label, open, roles, token, expires_at").eq("church_id", churchId).is("accepted_at", null).gt("expires_at", new Date().toISOString()).order("created_at", { ascending: false }),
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
  /** Website role (D-028), on top of the sermon role. Admins and Editors can already edit and publish. */
  const setWebsite = async (m: Member, role: WebsiteRole) => {
    setError(null);
    const sb = supabase();
    const grant = WEBSITE_GRANT[role];
    if (grant && !m.roles.includes(grant)) {
      const { error } = await sb.from("user_roles").insert({ church_id: ready.church.id, user_id: m.userId, role: grant, granted_by: ready.user.id });
      if (error) { setError(error.message); return; }
    }
    const drop = (["website_editor", "website_publisher"] as const).filter((r) => r !== grant && m.roles.includes(r));
    if (drop.length) {
      const { error } = await sb.from("user_roles").delete().eq("church_id", ready.church.id).eq("user_id", m.userId).in("role", drop);
      if (error) setError(error.message);
    }
    await load();
  };
  /** Prayer team: may read and answer prayer requests (the database's rule). */
  const setPrayer = async (m: Member, on: boolean) => {
    setError(null);
    const sb = supabase();
    const { error } = on
      ? await sb.from("user_roles").insert({ church_id: ready.church.id, user_id: m.userId, role: "prayer_team", granted_by: ready.user.id })
      : await sb.from("user_roles").delete().eq("church_id", ready.church.id).eq("user_id", m.userId).eq("role", "prayer_team");
    if (error) setError(error.message);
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
                <div className="flex items-center gap-1.5 truncate font-medium">{i.open && <QrCode className="h-4 w-4 shrink-0 text-gold-600" />}{i.open ? i.label : i.email}</div>
                <div className="text-xs text-stone-500">{t(`role_${moduleRole(i.roles)}`)} · {i.open ? `${t("inviteLinkSingleUse")} · ` : ""}{t("expires")} {new Date(i.expires_at).toLocaleDateString()}</div>
              </div>
              <ShareInvite invite={i} churchName={ready.church.name} />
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
          const others = m.roles.filter((r) => !MANAGED_ROLES.includes(r as never) && r !== "member" && !r.startsWith("website_") && r !== "prayer_team");
          const site = websiteRole(m.roles);
          const siteByRole = role === "admin" || role === "editor";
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
              {isAdmin && !me && !siteByRole ? (
                <select className="rounded-lg border border-stone-300 bg-surface px-2 py-1.5 text-sm" value={site} onChange={(e) => setWebsite(m, e.target.value as WebsiteRole)} aria-label={`${t("websiteRole")}: ${m.name}`} data-testid="member-website">
                  {WEBSITE_ROLES.map((r) => <option key={r} value={r}>{t("websiteRole")}: {t(`website_${r}`)}</option>)}
                </select>
              ) : site !== "none" && !siteByRole && <span className="rounded-full bg-sky-100 px-2.5 py-1 text-xs font-semibold text-sky-900">{t("websiteRole")}: {t(`website_${site}`)}</span>}
              {isAdmin && role !== "admin" ? (
                <label className="flex items-center gap-1.5 text-sm" data-testid="member-prayer">
                  <input type="checkbox" className="h-4 w-4 accent-amber-600" checked={m.roles.includes("prayer_team")} onChange={(e) => setPrayer(m, e.target.checked)} />
                  {t("prayerTeam")}
                </label>
              ) : m.roles.includes("prayer_team") && <span className="rounded-full bg-violet-100 px-2.5 py-1 text-xs font-semibold text-violet-900">{t("prayerTeam")}</span>}
              {isAdmin && !me && <button className="btn-ghost px-2 text-red-600" onClick={() => remove(m)} title={t("removeFromTeam")} aria-label={t("removeFromTeam")} data-testid="member-remove"><UserMinus className="h-4 w-4" /></button>}
            </div>
          );
        })}
      </section>
    </div>
  );
}

type InviteMode = "link" | "email";

/**
 * Invite someone (D-026):
 *  - Link / QR: for one named person; whoever opens it and signs in (any email or Google account) joins with the role.
 *    Single use, 7 days. Good for WhatsApp, or showing the QR in person.
 *  - By email: works only for that email address, 14 days.
 */
function InviteForm({ churchId, userId, churchName, roles, onCreated }: { churchId: string; userId: string; churchName: string; roles: ModuleRole[]; onCreated: () => void }) {
  const t = useT();
  const [mode, setMode] = useState<InviteMode>("link");
  const [email, setEmail] = useState("");
  const [label, setLabel] = useState("");
  const [role, setRole] = useState<ModuleRole>(roles.includes("editor") ? "editor" : "operator");
  const [busy, setBusy] = useState(false);
  const [created, setCreated] = useState<Pick<Invite, "email" | "label" | "open" | "token" | "roles"> | null>(null);
  const [error, setError] = useState<string | null>(null);
  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true); setError(null); setCreated(null);
    const grant = GRANT_FOR[role];
    const roleList = grant ? [grant, "member"] : ["member"];
    const row: Record<string, unknown> = mode === "link"
      ? { church_id: churchId, open: true, label: label.trim(), roles: roleList, invited_by: userId, expires_at: new Date(Date.now() + 7 * 86_400_000).toISOString() }
      : { church_id: churchId, email: email.trim().toLowerCase(), roles: roleList, invited_by: userId };
    const { data, error } = await supabase().from("invitations").insert(row).select("email, label, open, token, roles").single();
    setBusy(false);
    if (error) { setError(error.message); return; }
    setCreated(data as Pick<Invite, "email" | "label" | "open" | "token" | "roles">);
    setEmail(""); setLabel("");
    onCreated();
  };
  const tab = (m: InviteMode, label: string) => (
    <button type="button" role="tab" aria-selected={mode === m} onClick={() => { setMode(m); setCreated(null); setError(null); }} data-testid={`invite-mode-${m}`}
      className={`flex-1 rounded-md px-3 py-2 text-sm font-semibold sm:flex-none ${mode === m ? "bg-surface text-gold-900 shadow-sm" : "text-stone-500 hover:text-stone-700"}`}>{label}</button>
  );
  return (
    <section className="card space-y-3 p-5" data-testid="invite-form">
      <h2 className="flex items-center gap-2 font-semibold"><UserPlus className="h-4 w-4" />{t("inviteMember")}</h2>
      <div className="flex gap-1 rounded-lg bg-stone-100 p-1" role="tablist">
        {tab("link", t("inviteByLink"))}
        {tab("email", t("inviteByEmail"))}
      </div>
      <form onSubmit={submit} className="grid grid-cols-1 gap-3 sm:grid-cols-[1fr_auto_auto] sm:items-end">
        {mode === "link" ? (
          <div><label className="label" htmlFor="invite-label">{t("inviteFor")}</label><input id="invite-label" className="input" value={label} onChange={(e) => setLabel(e.target.value)} placeholder={t("inviteForPlaceholder")} required maxLength={80} /></div>
        ) : (
          <div><label className="label" htmlFor="invite-email">{t("email")}</label><input id="invite-email" type="email" className="input" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="name@gmail.com" required /></div>
        )}
        <div>
          <label className="label" htmlFor="invite-role">{t("role")}</label>
          <select id="invite-role" className="input" value={role} onChange={(e) => setRole(e.target.value as ModuleRole)}>
            {roles.map((r) => <option key={r} value={r}>{t(`role_${r}`)}</option>)}
          </select>
        </div>
        <button className="btn-primary" disabled={busy} data-testid="invite-send">{busy ? <Loader2 className="h-4 w-4 animate-spin" /> : mode === "link" ? <QrCode className="h-4 w-4" /> : <UserPlus className="h-4 w-4" />}{mode === "link" ? t("createInviteLink") : t("sendInvite")}</button>
      </form>
      <p className="text-xs text-stone-500">{mode === "link" ? t("inviteLinkHint") : t("inviteEmailHint")} {t(`roleHint_${role}`)}</p>
      {error && <p className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700" role="alert">{error}</p>}
      {created && (
        <div className="space-y-3 rounded-lg bg-emerald-50 p-3 text-sm text-emerald-900" data-testid="invite-created">
          <p>{created.open ? t("inviteLinkCreated").replace("{name}", created.label ?? "") : t("inviteCreated").replace("{email}", created.email ?? "")}</p>
          <ShareInvite invite={created} churchName={churchName} showQr={!!created.open} />
        </div>
      )}
    </section>
  );
}

/** Copy the link, send it by WhatsApp or the admin's own email app, or show / download its QR code. */
function ShareInvite({ invite, churchName, showQr = false }: { invite: Pick<Invite, "email" | "label" | "open" | "token" | "roles">; churchName: string; showQr?: boolean }) {
  const t = useT();
  const [copied, setCopied] = useState(false);
  const [qrOpen, setQrOpen] = useState(showQr);
  const url = inviteUrl(invite.token);
  const role = t(`role_${moduleRole(invite.roles)}`);
  const text = invite.open
    ? t("inviteLinkMessage").replace("{church}", churchName).replace("{name}", invite.label ?? "").replace("{role}", role).replace("{url}", url)
    : `${churchName}: you're invited to the church team app. Open this link and sign in with ${invite.email}: ${url}`;
  return (
    <div className="space-y-2">
      <span className="flex flex-wrap items-center gap-1.5">
        <button type="button" className="btn-secondary px-2.5 py-1 text-xs" data-testid="invite-copy" data-url={url}
          onClick={async () => { await navigator.clipboard.writeText(url).catch(() => {}); setCopied(true); setTimeout(() => setCopied(false), 1500); }}>
          {copied ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}{copied ? t("copied") : t("copyLink")}
        </button>
        <a className="btn-secondary px-2.5 py-1 text-xs" href={`https://wa.me/?text=${encodeURIComponent(text)}`} target="_blank" rel="noreferrer"><MessageCircle className="h-3.5 w-3.5" />{t("shareWhatsApp")}</a>
        {invite.open ? (
          <button type="button" className="btn-secondary px-2.5 py-1 text-xs" onClick={() => setQrOpen(!qrOpen)} aria-expanded={qrOpen} data-testid="invite-qr-toggle"><QrCode className="h-3.5 w-3.5" />{t("qrCode")}</button>
        ) : (
          <a className="btn-secondary px-2.5 py-1 text-xs" href={`mailto:${encodeURIComponent(invite.email ?? "")}?subject=${encodeURIComponent(`${churchName} — church team invitation`)}&body=${encodeURIComponent(text)}`}><Mail className="h-3.5 w-3.5" />{t("emailInvite")}</a>
        )}
      </span>
      {invite.open && qrOpen && <InviteQr url={url} name={invite.label ?? ""} role={role} churchName={churchName} />}
    </div>
  );
}

/** The invite link as a QR code: scan it with a phone camera to open the link. Made in the browser (nothing is sent anywhere). */
function InviteQr({ url, name, role, churchName }: { url: string; name: string; role: string; churchName: string }) {
  const t = useT();
  const [svg, setSvg] = useState<string | null>(null);
  useEffect(() => {
    let live = true;
    QRCode.toString(url, { type: "svg", margin: 2, errorCorrectionLevel: "M", color: { dark: "#1c1917", light: "#ffffff" } }).then((s) => { if (live) setSvg(s); });
    return () => { live = false; };
  }, [url]);
  const download = async () => {
    const png = await QRCode.toDataURL(url, { width: 640, margin: 3, errorCorrectionLevel: "M" });
    const a = document.createElement("a");
    a.href = png;
    a.download = `invite-${(name || "member").replace(/[^\p{L}\p{N}]+/gu, "-").toLowerCase()}.png`;
    a.click();
  };
  return (
    <div className="flex flex-wrap items-center gap-4 rounded-lg bg-surface p-3 text-stone-800 ring-1 ring-stone-200" data-testid="invite-qr">
      {/* SVG is generated locally by the qrcode library from our own invite URL. */}
      {svg ? <div className="h-40 w-40 shrink-0 [&>svg]:h-full [&>svg]:w-full" role="img" aria-label={t("qrCode")} dangerouslySetInnerHTML={{ __html: svg }} />
        : <div className="flex h-40 w-40 items-center justify-center"><Loader2 className="h-5 w-5 animate-spin text-gold-500" /></div>}
      <div className="min-w-0 flex-1 space-y-1.5 text-sm">
        <div className="font-semibold">{name}</div>
        <div className="text-xs text-stone-500">{churchName} · {role}</div>
        <p className="text-xs text-stone-600">{t("qrHint")}</p>
        <button type="button" className="btn-secondary px-2.5 py-1 text-xs" onClick={download} data-testid="invite-qr-download"><Download className="h-3.5 w-3.5" />{t("downloadQr")}</button>
      </div>
    </div>
  );
}
