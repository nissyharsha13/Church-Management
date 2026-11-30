"use client";

import { LogOut } from "lucide-react";
import { SetPassword } from "@/components/auth/SetPassword";
import { useT } from "@/lib/i18n";
import { useSession } from "@/lib/session";

/** Your account: who you are, your role, password, sign out. */
export default function AccountPage() {
  const t = useT();
  const { session, signOut } = useSession();
  if (session.status !== "ready") return null;
  return (
    <div className="mx-auto max-w-lg space-y-5">
      <h1 className="text-2xl font-bold">{t("account")}</h1>
      <section className="card space-y-1 p-5">
        <div className="text-lg font-semibold">{session.user.name}</div>
        <div className="text-sm text-stone-600">{session.user.email}</div>
        <div className="text-sm text-stone-600">{session.church.name} · <span className="font-semibold text-gold-800" data-testid="my-role">{t(`role_${session.role}`)}</span></div>
      </section>
      <section className="card p-5"><SetPassword /></section>
      <button className="btn-secondary" onClick={signOut}><LogOut className="h-4 w-4" />{t("signOut")}</button>
    </div>
  );
}
