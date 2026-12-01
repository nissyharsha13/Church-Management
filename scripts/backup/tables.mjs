// The church's own data, in the order it must be restored (a table only after the tables it points to).
// key = the columns that identify a row (used to update existing rows instead of duplicating them).
export const TABLES = [
  { name: "churches",        key: "id" },
  { name: "event_types",     key: "id" },
  { name: "funds",           key: "id" },
  { name: "people",          key: "id",                     users: ["user_id", "created_by"] },
  { name: "user_roles",      key: "church_id,user_id,role", users: ["user_id", "granted_by"] },
  { name: "invitations",     key: "id",                     users: ["invited_by", "accepted_by"] },
  { name: "sermons",         key: "id",                     users: ["updated_by"] },
  { name: "sermon_media",    key: "id",                     users: ["updated_by"] },
  { name: "notices",         key: "id",                     users: ["updated_by"] },
  { name: "sermon_sessions", key: "id",                     users: ["updated_by"] },
  { name: "sermon_settings", key: "church_id",              users: ["updated_by"] },
  { name: "church_youtube",  key: "church_id",              users: ["connected_by"] },
  // Added with the website (D-028). Publish history (site_revisions) is not restored: publishing again recreates it.
  { name: "site_pages",      key: "church_id,page",         users: ["published_by", "updated_by"] },
  { name: "prayer_requests", key: "id",                     users: ["submitted_by", "assigned_to"] },
];

/** Supabase address + secret key from the environment (never from the code or a chat). */
export function connection() {
  const url = process.env.SUPABASE_URL;
  const key = process.env.SUPABASE_SECRET_KEY || process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !key) {
    console.error("Set SUPABASE_URL and SUPABASE_SECRET_KEY first (Supabase → Project Settings → API Keys → secret key).");
    process.exit(1);
  }
  return { url, key };
}

export function arg(name, fallback = null) {
  const i = process.argv.indexOf(`--${name}`);
  return i > -1 ? process.argv[i + 1] : fallback;
}
export const flag = (name) => process.argv.includes(`--${name}`);
