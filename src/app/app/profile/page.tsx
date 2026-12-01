"use client";

import { useEffect, useRef, useState } from "react";
import { BadgeCheck, Camera, Check, CircleAlert, Loader2, LogOut, Mail, Trash2 } from "lucide-react";
import { Avatar } from "@/components/Avatar";
import { SetPassword } from "@/components/auth/SetPassword";
import { useT } from "@/lib/i18n";
import { personName, useSession, type SessionUser } from "@/lib/session";
import { normalizeMobile } from "@/lib/session/profile";
import { supabase } from "@/lib/supabase/client";

/** Your profile (D-023): name, display name, photo, email (verified by code), mobile, password. */
export default function ProfilePage() {
  const t = useT();
  const { session, signOut } = useSession();
  if (session.status !== "ready") return null;
  return (
    <div className="mx-auto max-w-2xl space-y-5">
      <h1 className="text-2xl font-bold">{t("profile")}</h1>
      <Details user={session.user} churchId={session.church.id} />
      <EmailSection user={session.user} />
      <section className="card p-5"><SetPassword /></section>
      <section className="card flex flex-wrap items-center justify-between gap-3 p-5 text-sm">
        <div>
          <div className="label mb-0">{t("yourChurch")}</div>
          <div className="text-stone-700">{session.church.name} · <span className="font-semibold text-gold-800" data-testid="my-role">{t(`role_${session.role}`)}</span></div>
        </div>
        <button className="btn-secondary" onClick={signOut}><LogOut className="h-4 w-4" />{t("signOut")}</button>
      </section>
    </div>
  );
}

type Msg = { ok: boolean; text: string } | null;

function Details({ user, churchId }: { user: SessionUser; churchId: string }) {
  const t = useT();
  const { reload } = useSession();
  const [first, setFirst] = useState(user.firstName);
  const [last, setLast] = useState(user.lastName);
  const [display, setDisplay] = useState(user.displayName);
  const [phone, setPhone] = useState(user.phone);
  const [busy, setBusy] = useState<"save" | "photo" | null>(null);
  const [msg, setMsg] = useState<Msg>(null);
  const file = useRef<HTMLInputElement>(null);
  /** What's saved now: a photo change keeps these (not unsaved edits in the form). */
  const saved = useRef({ first: user.firstName, last: user.lastName, display: user.displayName, phone: user.phone, photo: user.photoPath });
  const preview = personName({ displayName: display, firstName: first, lastName: last }) || user.email.split("@")[0];

  /** Save to the church's `people` row (creates it for members who joined by invitation). */
  const persist = async (photoPath: string, values = { first, last, display, phone }) => {
    const { error } = await supabase().rpc("save_my_profile", {
      p_church: churchId, p_first: values.first, p_last: values.last, p_display: values.display, p_phone: values.phone, p_photo: photoPath,
    });
    if (error) throw new Error(error.message);
  };

  const save = async (e: React.FormEvent) => {
    e.preventDefault();
    setMsg(null);
    if (!first.trim()) { setMsg({ ok: false, text: t("firstNameRequired") }); return; }
    const mobile = normalizeMobile(phone);
    if (mobile === null) { setMsg({ ok: false, text: t("mobileInvalid") }); return; }
    setBusy("save");
    try {
      await persist(saved.current.photo, { first, last, display, phone: mobile });
      saved.current = { ...saved.current, first, last, display, phone: mobile };
      // Keep the sign-in name in step (shown by Supabase, e.g. in emails).
      await supabase().auth.updateUser({ data: { full_name: [first.trim(), last.trim()].filter(Boolean).join(" ") } });
      setPhone(mobile);
      await reload();
      setMsg({ ok: true, text: t("profileSaved") });
    } catch (err) { setMsg({ ok: false, text: (err as Error).message }); }
    setBusy(null);
  };

  /** A new photo is saved straight away (cropped to a square, made small). Name changes still need "Save profile". */
  const onPhoto = async (f: File | undefined) => {
    if (!f) return;
    setMsg(null); setBusy("photo");
    try {
      const blob = await squareJpeg(f, 320);
      const path = `${user.id}/${Date.now()}.jpg`;
      const sb = supabase();
      const { error } = await sb.storage.from("avatars").upload(path, blob, { contentType: "image/jpeg" });
      if (error) throw new Error(error.message);
      const before = saved.current;
      await persist(path, { first: before.first || first || user.email.split("@")[0], last: before.last, display: before.display, phone: before.phone });
      saved.current = { ...before, first: before.first || first || user.email.split("@")[0], photo: path };
      if (before.photo) await sb.storage.from("avatars").remove([before.photo]);
      await reload();
    } catch (err) { setMsg({ ok: false, text: (err as Error).message === "image" ? t("photoFailed") : (err as Error).message }); }
    setBusy(null);
    if (file.current) file.current.value = "";
  };
  const removePhoto = async () => {
    setMsg(null); setBusy("photo");
    try {
      const before = saved.current;
      await persist("", { first: before.first || first || user.email.split("@")[0], last: before.last, display: before.display, phone: before.phone });
      saved.current = { ...before, photo: "" };
      if (before.photo) await supabase().storage.from("avatars").remove([before.photo]);
      await reload();
    } catch (err) { setMsg({ ok: false, text: (err as Error).message }); }
    setBusy(null);
  };

  return (
    <form onSubmit={save} className="card space-y-5 p-5" data-testid="profile-form">
      <p className="text-sm text-stone-500">{t("profileHint")}</p>
      <div className="flex flex-wrap items-center gap-4">
        <Avatar name={preview} email={user.email} url={user.photoUrl} size={88} />
        <div className="space-y-2">
          <div className="flex flex-wrap gap-2">
            <button type="button" className="btn-secondary" onClick={() => file.current?.click()} disabled={!!busy} data-testid="photo-change">
              {busy === "photo" ? <Loader2 className="h-4 w-4 animate-spin" /> : <Camera className="h-4 w-4" />}{user.photoPath ? t("changePhoto") : t("addPhoto")}
            </button>
            {user.photoPath && <button type="button" className="btn-ghost" onClick={removePhoto} disabled={!!busy} data-testid="photo-remove"><Trash2 className="h-4 w-4" />{t("removePhoto")}</button>}
          </div>
          <p className="max-w-sm text-xs text-stone-500">{!user.photoPath && user.googlePhoto ? <span data-testid="photo-from-google">{t("photoFromGoogle")} </span> : null}{t("photoHint")}</p>
          <input ref={file} type="file" accept="image/jpeg,image/png,image/webp" className="hidden" onChange={(e) => onPhoto(e.target.files?.[0])} data-testid="photo-input" />
        </div>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div><label className="label" htmlFor="first-name">{t("firstName")} *</label><input id="first-name" className="input" value={first} onChange={(e) => setFirst(e.target.value)} autoComplete="given-name" required /></div>
        <div><label className="label" htmlFor="last-name">{t("lastName")}</label><input id="last-name" className="input" value={last} onChange={(e) => setLast(e.target.value)} autoComplete="family-name" /></div>
        <div className="sm:col-span-2">
          <label className="label" htmlFor="display-name">{t("displayName")}</label>
          <input id="display-name" className="input" value={display} onChange={(e) => setDisplay(e.target.value)} placeholder={first} autoComplete="nickname" />
          <p className="mt-1 text-xs text-stone-500">{t("displayNameHint")}</p>
        </div>
        <div className="sm:col-span-2">
          <label className="label" htmlFor="mobile">{t("mobileNumber")}</label>
          <input id="mobile" type="tel" className="input" value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="+91 98765 43210" autoComplete="tel" inputMode="tel" />
          <p className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-stone-500">
            {user.phone && (user.phoneVerified
              ? <span className="inline-flex items-center gap-1 font-medium text-emerald-700"><BadgeCheck className="h-3.5 w-3.5" />{t("verified")}</span>
              : <span className="inline-flex items-center gap-1 font-medium text-amber-700" data-testid="phone-unverified"><CircleAlert className="h-3.5 w-3.5" />{t("notVerifiedYet")}</span>)}
            <span>{t("mobileHint")}</span>
          </p>
        </div>
      </div>

      {msg && <p className={`rounded-lg px-3 py-2 text-sm ${msg.ok ? "bg-emerald-50 text-emerald-800" : "bg-red-50 text-red-700"}`} role="status" data-testid="profile-msg">{msg.text}</p>}
      <button className="btn-primary" disabled={!!busy} data-testid="profile-save">{busy === "save" ? <Loader2 className="h-4 w-4 animate-spin" /> : <Check className="h-4 w-4" />}{t("saveProfile")}</button>
    </form>
  );
}

/**
 * Email: shows whether it's verified; changing it sends a 6-digit code to the new address
 * (and, with Supabase's "secure email change", one to the current address too).
 */
function EmailSection({ user }: { user: SessionUser }) {
  const t = useT();
  const { reload } = useSession();
  const [step, setStep] = useState<"view" | "enter" | "code">("view");
  const [email, setEmail] = useState("");
  const [code, setCode] = useState("");
  const [needOld, setNeedOld] = useState(false);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<Msg>(null);
  const codeInput = useRef<HTMLInputElement>(null);
  useEffect(() => { if (step === "code") codeInput.current?.focus(); }, [step, needOld]);

  const send = async (e: React.FormEvent) => {
    e.preventDefault();
    const next = email.trim().toLowerCase();
    if (next === user.email.toLowerCase()) { setMsg({ ok: false, text: t("sameEmail") }); return; }
    setBusy(true); setMsg(null);
    const { error } = await supabase().auth.updateUser({ email: next }, { emailRedirectTo: `${window.location.origin}/auth/callback?next=/profile` });
    setBusy(false);
    if (error) { setMsg({ ok: false, text: error.message }); return; }
    setEmail(next); setNeedOld(false); setCode(""); setStep("code");
  };

  const verify = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true); setMsg(null);
    const sb = supabase();
    const token = code.replace(/\s/g, "");
    // The code may be the one sent to the new address or (secure change) the current one.
    let { error } = await sb.auth.verifyOtp({ email, token, type: "email_change" });
    if (error) ({ error } = await sb.auth.verifyOtp({ email: user.email, token, type: "email_change" }));
    if (error) { setBusy(false); setMsg({ ok: false, text: error.message }); return; }
    const { data } = await sb.auth.getUser();
    setBusy(false); setCode("");
    if (data.user?.email?.toLowerCase() === email) {
      setStep("view"); setMsg({ ok: true, text: t("emailChanged") });
      await reload();
    } else {
      setNeedOld(true); // one of two codes done; the other address still has to confirm
    }
  };

  return (
    <section className="card space-y-3 p-5" data-testid="email-section">
      <div className="flex flex-wrap items-center gap-2">
        <Mail className="h-4 w-4 text-stone-500" />
        <span className="font-semibold">{t("emailAddress")}</span>
        <span className="min-w-0 truncate text-stone-700" data-testid="my-email">{user.email}</span>
        {user.emailVerified
          ? <span className="inline-flex items-center gap-1 text-xs font-medium text-emerald-700" data-testid="email-verified"><BadgeCheck className="h-3.5 w-3.5" />{t("verified")}</span>
          : <span className="inline-flex items-center gap-1 text-xs font-medium text-amber-700"><CircleAlert className="h-3.5 w-3.5" />{t("notVerified")}</span>}
        {step === "view" && <button className="btn-ghost ml-auto text-sm" onClick={() => { setStep("enter"); setMsg(null); }} data-testid="email-change">{t("changeEmail")}</button>}
      </div>
      <p className="text-xs text-stone-500">{t("emailHint")}</p>

      {step === "enter" && (
        <form onSubmit={send} className="flex flex-wrap gap-2">
          <label className="sr-only" htmlFor="new-email">{t("newEmail")}</label>
          <input id="new-email" type="email" className="input min-w-0 flex-1" placeholder={t("newEmail")} value={email} onChange={(e) => setEmail(e.target.value)} required autoComplete="email" />
          <button className="btn-primary" disabled={busy} data-testid="email-send">{busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <Mail className="h-4 w-4" />}{t("sendCode")}</button>
          <button type="button" className="btn-ghost" onClick={() => { setStep("view"); setMsg(null); }}>{t("cancel")}</button>
        </form>
      )}
      {step === "code" && (
        <form onSubmit={verify} className="space-y-2">
          <p className="text-sm text-stone-600">{(needOld ? t("codeSentOld") : t("codeSentTo")).replace("{email}", needOld ? user.email : email)}</p>
          <div className="flex flex-wrap gap-2">
            <label className="sr-only" htmlFor="email-code">{t("verificationCode")}</label>
            <input id="email-code" ref={codeInput} className="input w-40 font-mono tracking-[0.3em]" inputMode="numeric" autoComplete="one-time-code" maxLength={10}
              placeholder="••••••" value={code} onChange={(e) => setCode(e.target.value)} required />
            <button className="btn-primary" disabled={busy} data-testid="email-verify">{busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <BadgeCheck className="h-4 w-4" />}{t("verify")}</button>
            <button type="button" className="btn-ghost" onClick={() => { setStep("view"); setMsg(null); }}>{t("cancel")}</button>
          </div>
        </form>
      )}
      {msg && <p className={`rounded-lg px-3 py-2 text-sm ${msg.ok ? "bg-emerald-50 text-emerald-800" : "bg-red-50 text-red-700"}`} role="status">{msg.text}</p>}
    </section>
  );
}

/** Centre-crop to a square and shrink, so photos stay small and load fast everywhere. */
async function squareJpeg(f: File, size: number): Promise<Blob> {
  let bmp: ImageBitmap;
  try { bmp = await createImageBitmap(f); } catch { throw new Error("image"); }
  const side = Math.min(bmp.width, bmp.height);
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = size;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("image");
  ctx.drawImage(bmp, (bmp.width - side) / 2, (bmp.height - side) / 2, side, side, 0, 0, size, size);
  bmp.close();
  return new Promise((resolve, reject) => canvas.toBlob((b) => (b ? resolve(b) : reject(new Error("image"))), "image/jpeg", 0.86));
}
