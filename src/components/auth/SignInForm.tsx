"use client";

import { useState } from "react";
import { KeyRound, Loader2, LogIn, Mail, UserPlus } from "lucide-react";
import { useT } from "@/lib/i18n";
import { supabase } from "@/lib/supabase/client";

type Mode = "signin" | "signup" | "reset";

/** Google, or email + password (sign in / create account / reset). `next` = where to go afterwards. */
export function SignInForm({ next, allowSignUp = false, email: presetEmail = "" }: { next: string; allowSignUp?: boolean; email?: string }) {
  const t = useT();
  const [mode, setMode] = useState<Mode>("signin");
  const [email, setEmail] = useState(presetEmail);
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [info, setInfo] = useState<string | null>(null);
  const callback = (to: string) => `${window.location.origin}/auth/callback?next=${encodeURIComponent(to)}`;

  const google = async () => {
    setError(null);
    const { error } = await supabase().auth.signInWithOAuth({ provider: "google", options: { redirectTo: callback(next) } });
    if (error) setError(/provider is not enabled/i.test(error.message) ? t("googleNotEnabled") : error.message);
  };
  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true); setError(null); setInfo(null);
    const sb = supabase();
    try {
      if (mode === "signin") {
        const { error } = await sb.auth.signInWithPassword({ email: email.trim(), password });
        if (error) throw error;
        window.location.assign(next);
        return;
      }
      if (mode === "signup") {
        const { data, error } = await sb.auth.signUp({ email: email.trim(), password, options: { emailRedirectTo: callback(next), data: { password_set: true } } });
        if (error) throw error;
        if (data.session) { window.location.assign(next); return; }
        setInfo(t("checkEmailConfirm"));
      }
      if (mode === "reset") {
        const { error } = await sb.auth.resetPasswordForEmail(email.trim(), { redirectTo: callback("/app/profile?reset=1") });
        if (error) throw error;
        setInfo(t("checkEmailReset"));
      }
    } catch (err) {
      const msg = (err as Error).message || "";
      setError(/invalid login credentials/i.test(msg) ? t("invalidCredentials") : /email not confirmed/i.test(msg) ? t("emailNotConfirmed") : msg);
    }
    setBusy(false);
  };

  return (
    <div className="space-y-4">
      <button type="button" className="btn-secondary w-full py-2.5" onClick={google} data-testid="google-signin">
        <GoogleG />{t("continueWithGoogle")}
      </button>
      <div className="flex items-center gap-3 text-xs text-stone-400"><span className="h-px flex-1 bg-stone-200" />{t("orEmail")}<span className="h-px flex-1 bg-stone-200" /></div>
      <form onSubmit={submit} className="space-y-3">
        <div>
          <label className="label" htmlFor="email">{t("email")}</label>
          <input id="email" type="email" className="input" autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} required readOnly={!!presetEmail && mode !== "signin"} />
        </div>
        {mode !== "reset" && (
          <div>
            <label className="label" htmlFor="password">{t("password")}</label>
            <input id="password" type="password" className="input" autoComplete={mode === "signup" ? "new-password" : "current-password"} minLength={mode === "signup" ? 8 : undefined} value={password} onChange={(e) => setPassword(e.target.value)} required />
          </div>
        )}
        {error && <p className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700" role="alert">{error}</p>}
        {info && <p className="rounded-lg bg-emerald-50 px-3 py-2 text-sm text-emerald-800" role="status">{info}</p>}
        <button className="btn-primary w-full" disabled={busy} data-testid="email-submit">
          {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : mode === "signin" ? <LogIn className="h-4 w-4" /> : mode === "signup" ? <UserPlus className="h-4 w-4" /> : <Mail className="h-4 w-4" />}
          {mode === "signin" ? t("signIn") : mode === "signup" ? t("createAccount") : t("sendResetLink")}
        </button>
      </form>
      <div className="flex flex-wrap justify-between gap-2 text-sm">
        {mode !== "reset"
          ? <button type="button" className="flex items-center gap-1 text-stone-500 hover:text-gold-700" onClick={() => { setMode("reset"); setError(null); }}><KeyRound className="h-3.5 w-3.5" />{t("forgotPassword")}</button>
          : <button type="button" className="text-stone-500 hover:text-gold-700" onClick={() => setMode("signin")}>{t("backToSignIn")}</button>}
        {allowSignUp && mode === "signin" && <button type="button" className="text-gold-700 hover:underline" onClick={() => setMode("signup")} data-testid="mode-signup">{t("newHereCreate")}</button>}
        {allowSignUp && mode === "signup" && <button type="button" className="text-stone-500 hover:text-gold-700" onClick={() => setMode("signin")}>{t("haveAccount")}</button>}
      </div>
    </div>
  );
}

function GoogleG() {
  return (
    <svg viewBox="0 0 48 48" className="h-4 w-4" aria-hidden>
      <path fill="#EA4335" d="M24 9.5c3.5 0 6.6 1.2 9.1 3.6l6.8-6.8C35.8 2.4 30.3 0 24 0 14.6 0 6.6 5.4 2.6 13.3l7.9 6.1C12.4 13.7 17.7 9.5 24 9.5z" />
      <path fill="#4285F4" d="M46.1 24.5c0-1.6-.1-3.1-.4-4.5H24v9h12.4c-.5 2.9-2.2 5.3-4.6 6.9l7.4 5.7c4.3-4 6.9-9.9 6.9-17.1z" />
      <path fill="#FBBC05" d="M10.5 28.6c-.5-1.4-.8-3-.8-4.6s.3-3.2.8-4.6l-7.9-6.1C1 16.6 0 20.2 0 24s1 7.4 2.6 10.7l7.9-6.1z" />
      <path fill="#34A853" d="M24 48c6.5 0 11.9-2.1 15.9-5.8l-7.4-5.7c-2.1 1.4-4.8 2.3-8.5 2.3-6.3 0-11.6-4.2-13.5-9.9l-7.9 6.1C6.6 42.6 14.6 48 24 48z" />
    </svg>
  );
}
