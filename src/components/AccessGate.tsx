"use client";

import { useEffect, useState } from "react";
import { Church, Loader2, LogOut } from "lucide-react";
import { useT } from "@/lib/i18n";
import { useSession } from "@/lib/session";
import { DataSync } from "@/lib/sync/DataSync";
import { ChurchLogo, Wordmark } from "./ChurchLogo";

/**
 * Shows the app only to members of a church team. Signed in but not on a team:
 * explains how to get access, or (with the one-time setup code) creates the church.
 */
export function AccessGate({ children, dark = false }: { children: React.ReactNode; dark?: boolean }) {
  const { session } = useSession();
  useEffect(() => {
    // Full reload on purpose after an auth change (drops cached pages).
    // eslint-disable-next-line @next/next/no-location-assign-relative-destination
    if (session.status === "signed-out") window.location.assign(`/login?next=${encodeURIComponent(window.location.pathname + window.location.search)}`);
  }, [session.status]);
  if (session.status === "ready") return <><DataSync churchId={session.church.id} canEdit={session.can.edit} canAdmin={session.can.admin} canLive={session.can.live} />{children}</>;
  if (session.status === "no-access") return <NoAccess email={session.user.email} />;
  return <div className={`flex min-h-[50vh] items-center justify-center ${dark ? "bg-slate-950" : ""}`}><Loader2 className="h-6 w-6 animate-spin text-gold-500" /></div>;
}

function NoAccess({ email }: { email: string }) {
  const t = useT();
  const { reload, signOut } = useSession();
  const [setup, setSetup] = useState(false);
  const [code, setCode] = useState("");
  const [name, setName] = useState("Divine Church");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const create = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true); setError(null);
    const res = await fetch("/api/setup", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ code, name }) });
    const data = await res.json().catch(() => ({}));
    setBusy(false);
    if (!res.ok) { setError(data.message ?? "Could not create the church."); return; }
    await reload();
  };
  return (
    <main className="mx-auto flex min-h-[70vh] max-w-md flex-col items-center justify-center gap-4 px-4 text-center" data-testid="no-access">
      <ChurchLogo className="h-20 w-20" shine onLight />
      <Wordmark className="text-xl" onLight />
      <h1 className="text-xl font-bold">{t("noAccessTitle")}</h1>
      <p className="text-sm text-stone-600">{t("noAccessHint").replace("{email}", email)}</p>
      <div className="flex gap-2">
        <button className="btn-secondary" onClick={() => setSetup(!setup)} data-testid="setup-open"><Church className="h-4 w-4" />{t("setUpChurch")}</button>
        <button className="btn-ghost" onClick={signOut}><LogOut className="h-4 w-4" />{t("signOut")}</button>
      </div>
      {setup && (
        <form onSubmit={create} className="card w-full space-y-3 p-4 text-left">
          <p className="text-xs text-stone-500">{t("setUpChurchHint")}</p>
          <div><label className="label" htmlFor="setup-code">{t("setupCode")}</label><input id="setup-code" className="input" value={code} onChange={(e) => setCode(e.target.value)} required autoComplete="off" /></div>
          <div><label className="label" htmlFor="setup-name">{t("churchName")}</label><input id="setup-name" className="input" value={name} onChange={(e) => setName(e.target.value)} required /></div>
          {error && <p className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700" role="alert" data-testid="setup-error">{error}</p>}
          <button className="btn-primary w-full" disabled={busy} data-testid="setup-create">{busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <Church className="h-4 w-4" />}{t("createChurch")}</button>
        </form>
      )}
    </main>
  );
}
