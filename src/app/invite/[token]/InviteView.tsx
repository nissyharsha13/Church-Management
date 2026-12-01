"use client";

import { useCallback, useEffect, useState } from "react";
import { Check, Loader2, LogOut } from "lucide-react";
import { ChurchLogo, Wordmark } from "@/components/ChurchLogo";
import { SignInForm } from "@/components/auth/SignInForm";
import { SetPassword } from "@/components/auth/SetPassword";
import { useT } from "@/lib/i18n";
import { moduleRole } from "@/lib/session/roles";
import { supabase } from "@/lib/supabase/client";

type State = { kind: "checking" } | { kind: "signin" } | { kind: "accepting" } | { kind: "done"; email: string } | { kind: "error"; message: string; email: string }
  | { kind: "unusable"; why: "used" | "expired" | "missing" };

/** What the link is (D-026): readable before signing in, only with the secret link itself. */
interface Preview { church_name: string; roles: string[]; label: string | null; open: boolean; expires_at: string; status: "valid" | "used" | "expired"; accepted_by_me: boolean }

/**
 * Invitation link (/invite/<token>). Sign in (Google, or email + password), then the database accepts it and
 * grants the role. An email invitation needs that same email; a link / QR invitation (D-026) takes any account, once.
 */
/** Full reload on purpose after joining: the app loads with the new role. */
function goHome() {
  // eslint-disable-next-line @next/next/no-location-assign-relative-destination
  window.location.assign("/app");
}

export function InviteView({ token }: { token: string }) {
  const t = useT();
  const [state, setState] = useState<State>({ kind: "checking" });
  const [preview, setPreview] = useState<Preview | null>(null);

  const accept = useCallback(async () => {
    const sb = supabase();
    // Invitation emails sign people in with a link that carries the session in the #fragment.
    const hash = new URLSearchParams(window.location.hash.slice(1));
    if (hash.get("access_token") && hash.get("refresh_token")) {
      await sb.auth.setSession({ access_token: hash.get("access_token")!, refresh_token: hash.get("refresh_token")! });
      window.history.replaceState(null, "", window.location.pathname);
    }
    const { data: { user } } = await sb.auth.getUser();
    const { data: rows } = await sb.rpc("invitation_preview", { p_token: token });
    const p = (rows as Preview[] | null)?.[0] ?? null;
    setPreview(p);
    if (!p) { setState({ kind: "unusable", why: "missing" }); return; }
    if (p.status !== "valid") {
      // The same person opening their link again: they're already in.
      if (p.status === "used" && p.accepted_by_me) { setState({ kind: "done", email: user?.email ?? "" }); return; }
      setState({ kind: "unusable", why: p.status });
      return;
    }
    if (!user) { setState({ kind: "signin" }); return; }
    setState({ kind: "accepting" });
    const { error } = await sb.rpc("accept_invitation", { p_token: token });
    if (error) {
      // Already accepted by this same person (e.g. a second click): treat as done if they now have a role.
      const { data: roles } = await sb.from("user_roles").select("role").eq("user_id", user.id).limit(1);
      if (roles?.length && /invalid or expired/i.test(error.message)) { setState({ kind: "done", email: user.email ?? "" }); return; }
      setState({ kind: "error", message: error.message, email: user.email ?? "" });
      return;
    }
    setState({ kind: "done", email: user.email ?? "" });
  }, [token]);

  useEffect(() => { const id = setTimeout(() => { void accept(); }, 0); return () => clearTimeout(id); }, [accept]);

  return (
    <main className="flex min-h-screen items-center justify-center bg-[radial-gradient(ellipse_at_top,var(--color-gold-50)_0%,var(--background)_60%)] px-4">
      <div className="card w-full max-w-sm space-y-4 p-6" data-testid="invite">
        <div className="flex flex-col items-center gap-2 text-center">
          <ChurchLogo className="h-20 w-20" shine onLight />
          <Wordmark className="text-xl" onLight />
          <h1 className="text-lg font-semibold">{t("inviteTitle")}</h1>
          {preview && preview.status === "valid" && (
            <p className="text-sm text-stone-600" data-testid="invite-preview">
              {t("inviteToJoin").replace("{church}", preview.church_name).replace("{role}", t(`role_${moduleRole(preview.roles)}`))}
              {preview.open && preview.label && <span className="block text-xs text-stone-500">{t("inviteForName").replace("{name}", preview.label)}</span>}
            </p>
          )}
        </div>
        {(state.kind === "checking" || state.kind === "accepting") && <div className="flex justify-center py-4"><Loader2 className="h-6 w-6 animate-spin text-gold-500" /></div>}
        {state.kind === "signin" && (
          <>
            <p className="text-center text-sm text-stone-600">{preview?.open ? t("inviteSignInAny") : t("inviteSignIn")}</p>
            <SignInForm next={`/invite/${token}`} allowSignUp />
          </>
        )}
        {state.kind === "done" && (
          <div className="space-y-4" data-testid="invite-accepted">
            <p className="flex items-center justify-center gap-2 rounded-lg bg-emerald-50 px-3 py-2 text-sm text-emerald-800"><Check className="h-4 w-4" />{t("inviteAccepted")}</p>
            <SetPassword optional />
            <button className="btn-primary w-full" onClick={goHome} data-testid="invite-continue">{t("continue")}</button>
          </div>
        )}
        {state.kind === "unusable" && (
          <p className="rounded-lg bg-amber-50 px-3 py-2 text-center text-sm text-amber-900" role="alert" data-testid="invite-unusable">
            {state.why === "used" ? t("inviteUsed") : state.why === "expired" ? t("inviteExpired") : t("inviteMissing")}
          </p>
        )}
        {state.kind === "error" && (
          <div className="space-y-3">
            <p className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700" role="alert">{state.message}</p>
            {!preview?.open && <p className="text-xs text-stone-500">{t("inviteWrongEmail").replace("{email}", state.email)}</p>}
            <button className="btn-secondary w-full" onClick={async () => { await supabase().auth.signOut(); setState({ kind: "signin" }); }}><LogOut className="h-4 w-4" />{t("useAnotherAccount")}</button>
          </div>
        )}
      </div>
    </main>
  );
}
