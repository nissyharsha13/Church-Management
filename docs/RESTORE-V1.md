# Going back to Version 1.0.0

Version 1.0.0 was saved on **1 December 2026**. This guide brings the app and the church's data back to that point if a later change goes wrong.

**Start with section 0**, find your situation, and do only that part. Most problems need only part A (about 2 minutes).

---

## What was saved

| Part | Where it is | Notes |
|---|---|---|
| **App code** | GitHub, branch **`release/v1.0.0`** (commit `735a3d0`) in `nissyharsha13/Church-Management` | Do the one-time step in part G so it also becomes the official tag and release `v1.0.0` |
| **Live app** | Vercel deployment `dpl_79rLgnbcEBB9xataTd8QXsdJVtur` (project `church-management`) | The exact build that was live; it can be switched back on with one click |
| **Database structure** | `supabase/migrations/` (11 files) in the repository | Every table, access rule, function and storage bucket; verified identical to the live database |
| **Church data** | The file **`divine-church-data-v1.0.0-2026-12-01.json`** (38 KB), given to the Admin | Church profile, team roles, profiles, invitations, sermons (including deleted ones), notices, service log, settings, YouTube connection, event types, funds. **Not in GitHub**: it holds members' personal details |
| **Restore tools** | `scripts/backup/restore.mjs` and `export.mjs` in the repository | Put data back from a file; take a new backup any time |

**Not inside the backup, so look after these yourself:**
- **Uploaded files:** profile photos and media-library videos (part F).
- **Secret settings:** the passwords and keys stored in Vercel and Supabase (part H). Save them in a password manager now, while everything works.

**Check that the data file is intact:** its SHA-256 fingerprint is
`019c953fe4b297c55d40a3dccb56a598c96301844bbd6ade93930241b1f13a1a`.
- On a Mac, in Terminal: `shasum -a 256 divine-church-data-v1.0.0-2026-12-01.json`
- On Windows, in PowerShell: `Get-FileHash divine-church-data-v1.0.0-2026-12-01.json`

---

## 0. Which situation am I in?

| What happened | Do |
|---|---|
| After an update, the app looks wrong, crashes, or a feature stopped working; the data looks fine | **A** (2 min). If v1's build is gone from Vercel: **B** |
| Some sermons, notices or settings were deleted or changed by mistake | **C** |
| An update changed the database structure, and the old version of the app no longer works with it | Get a developer: **D + C** (rebuild on a fresh database) |
| The Supabase project is gone, broken, or can't be reached | **E** (full rebuild: D → C → F → H) |
| Photos or videos are missing | **F** |
| The app says it's paused, or nothing loads at all | See *Supabase free plan* in part I first |

---

## A. Switch the live app back to v1 (about 2 minutes, nothing to install)

1. Go to **vercel.com** → sign in → project **church-management** → **Deployments**.
2. Find the deployment for commit **735a3d0** ("Invite by link or QR code, accepted with any email (D-026)"), created **1 Dec 2026**.
   - Or open it directly: search for `dpl_79rLgnbcEBB9xataTd8QXsdJVtur`.
3. Click **⋯** → **Promote to Production**, or **Instant Rollback**, and confirm.
4. Within about a minute, https://church-management-xi.vercel.app runs v1 again. Reload the app on each device. The team's data isn't touched.

**Afterwards:**
- While rolled back, Vercel stops putting new updates live automatically.
- When a fixed version is ready, promote it the same way, or click **Undo Rollback**.

## B. Rebuild v1 from GitHub (if that deployment was deleted)

1. **Vercel → church-management → Deployments → Create Deployment**. It may be under the **⋯** menu at the top.
2. Choose the GitHub repository and enter the branch **`release/v1.0.0`**, or the commit `735a3d0f98844f227d9b47f2788d364ac8b226bd`.
3. Wait until it shows **Ready** (2–3 minutes), then **⋯ → Promote to Production**.

---

## C. Put the church's data back from the backup file

This adds back missing records and returns changed ones to their v1 state. **It never deletes anything that exists only in the database**, so anything added after 1 December stays.

**You need:**
- a computer with **Node.js 22 or newer** (nodejs.org) and **Git**;
- the backup file;
- the Supabase **secret key**. Find it under Supabase → project **church-management** → **Project Settings → API Keys → Secret keys**; reveal and copy it. Never paste it into a chat, an email or a file in the repository.

**Steps (Mac Terminal or Windows PowerShell):**

1. Get the restore tools: `git clone https://github.com/nissyharsha13/Church-Management.git` then `cd Church-Management` then `npm install`.
2. Put the backup file in a folder outside the repository, e.g. `~/Backups/`.
3. **Check first (changes nothing):** `node scripts/backup/restore.mjs --file ~/Backups/divine-church-data-v1.0.0-2026-12-01.json`
   - It lists each table and how many rows it would restore.
4. **Give the tools the database address and key, for this window only:**
   - Mac: `export SUPABASE_URL=https://tzanywoxjelajsxhbycv.supabase.co` and `export SUPABASE_SECRET_KEY=<paste the secret key>`
   - Windows PowerShell: `$env:SUPABASE_URL="https://tzanywoxjelajsxhbycv.supabase.co"` and `$env:SUPABASE_SECRET_KEY="<paste the secret key>"`
5. **Restore, starting small:** first one table, e.g. `node scripts/backup/restore.mjs --file ~/Backups/divine-church-data-v1.0.0-2026-12-01.json --apply --only notices`. Check the app shows it, then run the same command without `--only` to restore everything.
6. Close the window afterwards, so the key is forgotten.

**What you'll see, and what it means:**
- `✓ sermons: 7 restored`: done.
- `skipped (account not in this project)`: that person's sign-in account doesn't exist in this database (e.g. a brand-new project). They sign in again and you re-invite them from the Team page.
- **Deleted sermons come back as deleted.** The backup keeps them with their "deleted" mark. To bring one back into the list, a developer clears its `deleted_at`.
- **YouTube:** the connection only works if Vercel still has the same `AUTH_SECRET` (part H). If not, the Admin presses **Connect YouTube** again.

---

## D. Rebuild the database structure (developer)

Use this on a **new, empty** Supabase project only. Never run it on the live database.

1. Create the project: **supabase.com → New project**. Region **Mumbai (ap-south-1)**; save the database password in a password manager.
2. Apply the structure: **SQL Editor → New query**. Paste each file from `supabase/migrations/` **in filename order** (oldest first), and **Run** each one before the next.
   - The checksums in `supabase/migrations/README.md` confirm the files are unchanged.
3. Live updates: **Database → Replication → `supabase_realtime`**. Confirm `sermons`, `sermon_media`, `notices` and `sermon_settings` are listed; the `sermon_module` file adds them.
4. Sign-in settings (dashboard; not part of the database):
   - **Authentication → URL Configuration:**
     - **Site URL** `https://church-management-xi.vercel.app`
     - **Redirect URLs** `https://church-management-xi.vercel.app/**`
   - **Authentication → Sign In / Providers:**
     - **Email:** on, with "Confirm email" on.
     - **Google:** on, with the Google client ID and secret (part H).
       - Add the new project's callback URL `https://<new-project-ref>.supabase.co/auth/v1/callback` to the Google OAuth client.
5. Point the app at the new project:
   - **Vercel → Settings → Environment Variables:** update `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` (new project → Project Settings → API Keys).
   - Then **Redeploy**.
6. Bring the church back. **Don't press "Set up the church"**: that would create a second, empty church.
   1. Open the app and **create your account** (or sign in with Google). It will say "not on the church team yet". That's expected.
   2. Do **part C**. It recreates the church with its original id and all its data. The old team roles are skipped, because those accounts don't exist in the new project.
   3. Make yourself Admin: Supabase → **SQL Editor**, replace the email and run:
      ```sql
      insert into public.user_roles (church_id, user_id, role)
      select 'b4327702-9252-4790-9985-5c770af6aed1', id, r
      from auth.users, unnest(array['super_admin','member']::public.app_role[]) as r
      where email = 'your-email@example.com';
      ```
   4. Reload the app: you're the Admin of Divine Church with all its sermons and settings. Fill in your **Profile** again, then re-invite the team from the **Team** page.

## E. Full rebuild (everything lost)

Do these in order:
1. **D:** a new database with the v1 structure.
2. **A or B:** the v1 app.
3. **C:** the church's data.
4. **F:** photos and media.
5. **H:** confirm all settings.
6. **Re-invite the team** from the Team page. Their sign-in accounts lived in the old project.

---

## F. Photos and media files

- **Where they are:**
  - **Profile photos:** Supabase → **Storage → `avatars`**.
  - **Media library:** **`sermon-media`** (empty at v1).
  - **Website photos** (added after v1, D-030): **`site-media`**.
  - **Church logo:** stored inside the settings, so it's already in the backup file.
- **To keep copies:** open each bucket → each folder → select the files → **Download**. Keep them with the backup file.
- **To put them back:**
  - **Photos:** each person adds their photo again on their **Profile**. Google sign-ins show their Google picture automatically.
  - **Media:** re-upload in the **Media library**.
  - Devices that already had the media keep a copy offline too.

## G. Make v1 an official GitHub tag and release (one-time, 1 minute)

GitHub couldn't be changed this way from the building session, so do this once:
1. github.com/nissyharsha13/Church-Management → **Releases** → **Draft a new release**.
2. **Choose a tag** → type `v1.0.0` → **Create new tag** → **Target:** choose the branch `release/v1.0.0`.
3. Title **Version 1.0.0**. Paste: *Sermon planner, live screens, OBS and YouTube streaming, church team with roles and link/QR invitations, offline sync, phones and tablets. Restore guide: docs/RESTORE-V1.md.* → **Publish release**.
4. Protect the branch: **Settings → Branches → Add rule** → pattern `release/*` → leave "Allow deletions" **off** → Save.

## H. Secret settings to keep safe (write them in a password manager now)

These are **not** in GitHub or the backup file, on purpose. Copy each one from where it lives:

| Setting | Where | Why it matters |
|---|---|---|
| `AUTH_SECRET` | Vercel → Settings → Environment Variables | Unlocks the saved YouTube connection; if it changes, reconnect YouTube |
| `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET` | Vercel (and Google Cloud → Credentials) | YouTube connection and Google sign-in |
| `SETUP_CODE` | Vercel | Creating the church on a new database |
| `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` | Vercel (from the Supabase integration) | Which database the app uses |
| Supabase **database password** and **secret key** | Supabase → Project Settings | Restores (part C) and developer access |
| Google OAuth client for sign-in | Google Cloud → Credentials | Google sign-in (Supabase → Authentication → Providers → Google) |

## I. Good to know

- **Supabase free plan:** a project with no activity for about a week is **paused**. The data is kept, but the app can't load.
  - **Fix:** supabase.com → the project → **Restore project**, then wait a few minutes.
  - Regular use on Sundays normally keeps it awake.
- **Since version 1 (D-028):** the church website now takes the main address and the team app moved to `/app`. Going back to v1 (part A or B) removes the website and puts the app back at the main address; old bookmarks keep working either way. v1 works with the newer database: it simply doesn't use the website tables. A new backup (`export.mjs`) also includes the website's pages and prayer requests.
- **Taking a new backup** before big changes: `node scripts/backup/export.mjs --church divine-church --out ~/Backups/divine-church-<date>.json`. Set `SUPABASE_URL` and `SUPABASE_SECRET_KEY` first, as in part C step 4.
  - Keep backups on your computer or a private drive, **never** in the GitHub repository. The repository is public, and `.gitignore` already blocks these files from being added by mistake.
- **After going back to v1, check:**
  - sign in;
  - the sermon list loads;
  - open a sermon → **Start**, the screen window shows the Welcome board;
  - Team page lists everyone;
  - Settings → Live streaming shows the YouTube channel.
