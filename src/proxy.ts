import { NextResponse, type NextRequest } from "next/server";
import { createServerClient } from "@supabase/ssr";
import { SUPABASE_KEY, SUPABASE_URL } from "@/lib/supabase/config";

/**
 * Every page and API requires a signed-in team member (Supabase Auth), except
 * the public pages in the matcher below. Fails closed when Supabase isn't
 * configured. What a person may see or change is enforced by the database
 * (row-level security per church and role, D-021); this only keeps signed-out
 * visitors out and refreshes the session cookie.
 */
export async function proxy(req: NextRequest) {
  const isApi = req.nextUrl.pathname.startsWith("/api/");
  const deny = () => {
    if (isApi) return NextResponse.json({ error: "unauthorized" }, { status: 401 });
    const url = new URL("/login", req.url);
    const next = req.nextUrl.pathname + req.nextUrl.search;
    if (next !== "/") url.searchParams.set("next", next);
    return NextResponse.redirect(url);
  };
  if (!SUPABASE_URL || !SUPABASE_KEY) return deny();

  let res = NextResponse.next({ request: req });
  const supabase = createServerClient(SUPABASE_URL, SUPABASE_KEY, {
    cookies: {
      getAll: () => req.cookies.getAll(),
      setAll: (list) => {
        list.forEach(({ name, value }) => req.cookies.set(name, value));
        res = NextResponse.next({ request: req });
        list.forEach(({ name, value, options }) => res.cookies.set(name, value, options));
      },
    },
  });
  // Verifies the session (refreshing it when needed, which updates the cookies above).
  const { data } = await supabase.auth.getClaims();
  if (!data?.claims?.sub) return deny();
  return res;
}

export const config = {
  matcher: [
    // Everything except: sign-in + callback + invitation links, privacy/terms, the OBS presentation page,
    // Next static files, public Bible data, branding and the favicon.
    "/((?!login|auth/|invite/|privacy|terms|obs-screen|_next/static|_next/image|bibles/|branding/|favicon.ico).*)",
  ],
};
