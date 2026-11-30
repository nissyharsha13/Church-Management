import { timingSafeEqual } from "node:crypto";
import { serverSupabase } from "@/lib/supabase/server";
import { slugify } from "@/lib/session/roles";

/**
 * One-time church setup: the first admin signs in, enters SETUP_CODE (server
 * env) and the church name; the database creates the church and makes them its
 * admin (public.create_church). Without the code nobody can create one here.
 */
export async function POST(req: Request) {
  const expected = process.env.SETUP_CODE ?? "";
  const { code = "", name = "" } = (await req.json().catch(() => ({}))) as { code?: string; name?: string };
  const a = Buffer.from(String(code)), b = Buffer.from(expected);
  if (!expected || a.length !== b.length || !timingSafeEqual(a, b)) {
    return Response.json({ error: "bad_code", message: "That setup code isn't right." }, { status: 403 });
  }
  const clean = String(name).trim().slice(0, 80);
  if (!clean) return Response.json({ error: "bad_name", message: "Enter the church name." }, { status: 400 });
  const sb = await serverSupabase();
  const { data, error } = await sb.rpc("create_church", { p_name: clean, p_slug: slugify(clean) });
  if (error) return Response.json({ error: "failed", message: error.message }, { status: 400 });
  return Response.json({ churchId: data });
}
