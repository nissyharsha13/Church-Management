// Take a fresh backup of one church's data (docs/RESTORE-V1.md, "Making a new backup").
//
//   node scripts/backup/export.mjs --church divine-church --out ~/Backups/divine-church-2027-01-01.json
//
// Needs SUPABASE_URL and SUPABASE_SECRET_KEY in the environment. The file contains members' personal details:
// keep it private (your computer / private drive), never in the public GitHub repository.
import { writeFileSync } from "node:fs";
import { TABLES, arg, connection } from "./tables.mjs";

const slug = arg("church", "divine-church");
const out = arg("out");
if (!out) { console.error("Usage: node scripts/backup/export.mjs --church <slug> --out <file.json>"); process.exit(1); }

const { url, key } = connection();
const { createClient } = await import("@supabase/supabase-js");
const sb = createClient(url, key, { auth: { persistSession: false } });

const { data: church, error } = await sb.from("churches").select("id, name, slug").eq("slug", slug).single();
if (error) { console.error(`Church "${slug}" not found:`, error.message); process.exit(1); }

const tables = {};
for (const t of TABLES) {
  const col = t.name === "churches" ? "id" : "church_id";
  const rows = [];
  for (let from = 0; ; from += 1000) {
    const { data, error: e } = await sb.from(t.name).select("*").eq(col, church.id).range(from, from + 999);
    if (e) { console.error(`${t.name}:`, e.message); process.exit(1); }
    rows.push(...data);
    if (data.length < 1000) break;
  }
  tables[t.name] = rows;
  console.log(`  ${t.name.padEnd(16)} ${String(rows.length).padStart(4)} rows`);
}

const today = new Date().toISOString().slice(0, 10);
writeFileSync(out, JSON.stringify({
  format: "church-backup/1",
  label: `${church.name} — backup ${today}`,
  taken_at: today,
  app_version: process.env.APP_VERSION ?? "(see git)",
  schema_version: "(latest file in supabase/migrations when taken)",
  church,
  notes: ["Uploaded files (photos, media) are not inside this file; see docs/RESTORE-V1.md."],
  tables,
}, null, 2) + "\n");
console.log(`\nSaved ${out}. Keep it private: it contains members' personal details.`);
