"use client";

import { useState } from "react";
import { Check, KeyRound, Loader2 } from "lucide-react";
import { useT } from "@/lib/i18n";
import { supabase } from "@/lib/supabase/client";

/** Set or change the password for email + password sign-in (Google users can add one too). */
export function SetPassword({ optional = false }: { optional?: boolean }) {
  const t = useT();
  const [open, setOpen] = useState(!optional);
  const [pw, setPw] = useState("");
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  if (!open) return <button className="btn-ghost w-full text-sm" onClick={() => setOpen(true)}><KeyRound className="h-4 w-4" />{t("setPasswordOptional")}</button>;
  const save = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true); setMsg(null);
    const { error } = await supabase().auth.updateUser({ password: pw, data: { password_set: true } });
    setBusy(false);
    setMsg(error ? { ok: false, text: error.message } : { ok: true, text: t("passwordSaved") });
    if (!error) setPw("");
  };
  return (
    <form onSubmit={save} className="space-y-2">
      <label className="label" htmlFor="new-password">{t("newPassword")}</label>
      <div className="flex gap-2">
        <input id="new-password" type="password" className="input" minLength={8} autoComplete="new-password" value={pw} onChange={(e) => setPw(e.target.value)} required />
        <button className="btn-secondary" disabled={busy}>{busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <Check className="h-4 w-4" />}{t("save")}</button>
      </div>
      {msg && <p className={`text-xs ${msg.ok ? "text-emerald-700" : "text-red-700"}`} role="status">{msg.text}</p>}
    </form>
  );
}
