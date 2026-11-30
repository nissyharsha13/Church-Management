"use client";

import { ChurchLogo, Wordmark } from "@/components/ChurchLogo";
import { SignInForm } from "@/components/auth/SignInForm";
import { useT } from "@/lib/i18n";

export function LoginView({ next, error }: { next: string; error: string | null }) {
  const t = useT();
  return (
    <main className="flex min-h-screen items-center justify-center bg-[radial-gradient(ellipse_at_top,var(--color-gold-50)_0%,var(--background)_60%)] px-4">
      <div className="card w-full max-w-sm space-y-4 p-6">
        <div className="flex flex-col items-center gap-2 pb-1 text-center">
          <ChurchLogo className="h-24 w-24" shine onLight />
          <Wordmark className="text-2xl" onLight />
          <p className="text-sm text-stone-500">{t("signInTeam")}</p>
        </div>
        {error && <p className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700" role="alert">{error}</p>}
        <SignInForm next={next} allowSignUp />
        <p className="text-center text-xs text-stone-500">{t("invitedHint")}</p>
      </div>
    </main>
  );
}
