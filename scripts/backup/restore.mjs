// Put a church's data back from a backup file (docs/RESTORE-V1.md, step C).
//
//   node scripts/backup/restore.mjs --file <backup.json>            check only: what would be restored (changes nothing)
//   node scripts/backup/restore.mjs --file <backup.json> --apply    write it to the database
//   options: --only sermons,notices    restore just these tables
//
// Needs SUPABASE_URL and SUPABASE_SECRET_KEY in the environment (only when using --apply).
// Rows are added or updated by their id: nothing that exists only in the database is deleted.
import { readFileSync } from "node:fs";
import { TABLES, arg, connection, flag } from "./tables.mjs";

const file = arg("file");
if (!file) { console.error("Usage: node scripts/backup/restore.mjs --file <backup.json> [--apply] [--only t1,t2]"); process.exit(1); }
const backup = JSON.parse(readFileSync(file, "utf8"));
if (backup.format !== "church-backup/1" || !backup.tables) { console.error("This doesn't look like a church backup file."); process.exit(1); }
const only = arg("only")?.split(",").map((s) => s.trim()).filter(Boolean) ?? null;
const apply = flag("apply");
const tables = TABLES.filter((t) => !only || only.includes(t.name));

console.log(`Backup: ${backup.label ?? ""} (taken ${backup.taken_at}, app ${backup.app_version}, database ${backup.schema_version})`);
console.log(`Church: ${backup.church?.name} (${backup.church?.id})`);
for (const t of tables) console.log(`  ${t.name.padEnd(16)} ${String(backup.tables[t.name]?.length ?? 0).padStart(4)} rows`);
if (!apply) {
  console.log("\nCheck only — nothing was changed. Add --apply to restore.");
  process.exit(0);
}

const { url, key } = connection();
const { createClient } = await import("@supabase/supabase-js");
const sb = createClient(url, key, { auth: { persistSession: false } });

// Team accounts (sign-ins) live in Supabase Auth, not in this file. Rows that point to an account that doesn't
// exist in this project (e.g. a brand-new project) are skipped and listed: those people sign in again and are re-invited.
const users = new Set();
for (let page = 1; ; page++) {
  const { data, error } = await sb.auth.admin.listUsers({ page, perPage: 1000 });
  if (error) { console.error("Couldn't list accounts:", error.message); process.exit(1); }
  data.users.forEach((u) => users.add(u.id));
  if (data.users.length < 1000) break;
}

let failed = 0;
for (const t of tables) {
  const rows = backup.tables[t.name] ?? [];
  if (!rows.length) { console.log(`- ${t.name}: nothing to restore`); continue; }
  const usable = [];
  const skipped = [];
  for (const r of rows) {
    const row = { ...r };
    for (const col of t.users ?? []) {
      if (row[col] && !users.has(row[col])) {
        // A required link to a missing account → skip the row; an optional one ("who changed it") → clear it.
        if (col === "user_id" && t.name === "user_roles") { skipped.push(row); row.__skip = true; break; }
        row[col] = null;
      }
    }
    if (!row.__skip) usable.push(row);
  }
  const { error } = await sb.from(t.name).upsert(usable, { onConflict: t.key });
  if (error) { failed++; console.log(`✗ ${t.name}: ${error.message}`); continue; }
  console.log(`✓ ${t.name}: ${usable.length} restored${skipped.length ? `, ${skipped.length} skipped (account not in this project)` : ""}`);
}
console.log(failed ? `\nFinished with ${failed} table(s) not restored — see above.` : "\nRestore finished.");
process.exit(failed ? 1 : 0);
