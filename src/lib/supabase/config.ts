/** Supabase project (church database + sign-in). The publishable key is safe in the browser; RLS protects data. */
export const SUPABASE_URL = process.env.NEXT_PUBLIC_SUPABASE_URL ?? "";
export const SUPABASE_KEY = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY ?? "";
export const supabaseConfigured = () => !!(SUPABASE_URL && SUPABASE_KEY);
