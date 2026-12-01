import { NextResponse } from "next/server";
import { serverSupabase } from "@/lib/supabase/server";

/** Completes Google sign-in, email confirmations and password-reset links (PKCE code → session cookie). */
export async function GET(req: Request) {
  const url = new URL(req.url);
  const code = url.searchParams.get("code");
  const raw = url.searchParams.get("next") ?? "/app";
  const next = raw.startsWith("/") && !raw.startsWith("//") ? raw : "/app";
  if (code) {
    const sb = await serverSupabase();
    const { error } = await sb.auth.exchangeCodeForSession(code);
    if (!error) return NextResponse.redirect(new URL(next, url.origin));
    return NextResponse.redirect(new URL(`/login?error=${encodeURIComponent(error.message)}&next=${encodeURIComponent(next)}`, url.origin));
  }
  const err = url.searchParams.get("error_description") ?? url.searchParams.get("error");
  return NextResponse.redirect(new URL(`/login${err ? `?error=${encodeURIComponent(err)}` : ""}`, url.origin));
}
