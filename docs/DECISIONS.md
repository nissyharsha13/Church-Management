# Decision log

Each entry says what we decided, why, and what would make us revisit it.

### D-001: Web app (Next.js) with a second browser window as the screen
- **Why**: one codebase for planning and presenting, and later the public website. Runs on any laptop with Chrome or Edge, and is easy to distribute to other churches.
- **Revisit if**: we need IP/NDI cameras, local-network control without internet, or kiosk-style start-up. Then we wrap it in a desktop app (Tauri/Electron) rather than rewrite it.

### D-002: Local-first storage (IndexedDB) for the prototype
- **Why**: the pastor uses one computer. It works with no internet, there are no accounts or credentials to set up, and failures in the cloud can't break a Sunday service. Every record has `churchId` so cloud sync can be added later.
- **Trade-off**: data lives in that one browser profile. Back it up or add sync (Phase 4) before relying on it long-term.
- **Revisit when**: the media person needs a second device, or we need login.

### D-003: No separate Service entity yet
- **Why**: keeping the prototype small. `sermon.date` + `serviceName` carry the same information.
- **Plan**: introduce `Service` when the Events or Choir module starts, then migrate each sermon to a `serviceId`.

### D-004: Console is the source of truth; full state is broadcast on every change
- **Why**: a display that reloads, or a second display, gets everything in one message. There are no partial updates to drift out of sync. The transport is an interface, so a network transport can be added later.

### D-005: All actions are plain controller functions
- **Why**: buttons, keyboard, clicker and the future AI listener call the same functions. The AI starts in suggest mode (agreed with the pastor), then automatic.

### D-006: Bible translations bundled only if public domain or openly licensed
- **Why**: we intend to distribute to other churches. NIV, ESV, NKJV and NLT are copyrighted and need a licence or an API. See BIBLES.md.
- **Default**: Telugu IRV (primary) + KJV (secondary). Changeable per sermon and in Settings.

### D-007: Cameras: browser camera now, OBS decision deferred
- **Why**: one camera today, which works in the browser (USB or HDMI capture). Multiple cameras and livestreaming will probably be better handled by controlling OBS than by rebuilding a video switcher. To be decided in Phase 3 once we know the church's streaming setup.

### D-008: Telugu is primary on screen
- **Why**: requested by the pastor. Telugu on top in a larger size, English below, switchable (Both / Telugu / English) during the sermon.

### D-009: Short Telugu book names for display
- **Why**: "రోమా 8:28" reads better on screen than "రోమీయులకు రాసిన పత్రిక 8:28". The long forms stay as aliases for search. Needs native-speaker review.

### D-010: Single admin login with a signed cookie (no auth provider yet)
- **What**: `ADMIN_USERNAME` + scrypt `ADMIN_PASSWORD_HASH` + `AUTH_SECRET`, all set as environment variables. A successful login sets an HMAC-signed, httpOnly, SameSite=Lax, Secure cookie (30 days, renewed automatically so it never expires during a service). `src/proxy.ts` protects every page and API. Login and logout, Next static files and the public-domain `/bibles/*` data are exempt. If the variables are missing, the app stays locked.
- **Why**: one admin user for the prototype. There's no user database to run and no third-party account, and it works the same on Vercel and on the church laptop.
- **Limits**: one account, no password-reset flow (generate a new hash with `npm run auth:hash`), and the login throttle (5 failures per 15 minutes per IP) is per server instance.
- **Revisit when**: we add the media-person role or several churches. Then move to a real auth provider with per-user accounts and roles, together with the cloud database (Phase 4).

### D-011: Telugu transliteration through an AI model (Vercel AI Gateway)
- **What**: Each "తెలుగులో మార్చు" button (topic, gist, pointer titles, notes) sends the field to `/api/transliterate`. That route calls `anthropic/claude-haiku-5.5` (override with `AI_GATEWAY_MODEL`) through Vercel AI Gateway and replaces the field. Undo restores the previous text. Only the script changes, never the meaning; English words and verse references are kept.
- **Why**: chosen by the pastor over offline rules (which can't spell casual "Tenglish" such as "devudu" → దేవుడు correctly) and over Google's unofficial input-tools endpoint (no API agreement).
- **Auth/cost**: on Vercel the deployment authenticates with OIDC automatically. Running locally needs `AI_GATEWAY_API_KEY`. It costs about $0.0001 per conversion and is covered by AI Gateway's monthly free credit. Input is capped at 4,000 characters, and the route sits behind the admin login.
- **Offline**: needs internet while planning only. Presenting never calls it.

### D-012: Verse picking is select-first, type-second
- **Why**: pastor feedback. A book dropdown grouped by testament, then chapter, then a grid of every verse (tap one verse, or tap the first and last for a range) is easier than typing. Typing stays as the second tab, and is also available in the console as "Quick verse". The same `VerseSelector` component powers the planner and the console's "Pick a verse".

### D-013: White & gold theme; gold emblem traced from the YouTube banner
- **App**: warm white background, gold accents and glossy-gold primary buttons. The deeper gold gradient is used on white so highlights stay visible. The presenter console stays dark on purpose to avoid glare in a dim hall, with gold accents and red for "Live".
- **Screen**: black-and-gold backdrop, gold wordmark (Cinzel, bundled offline) and gold emblem.
- **Logo**: the crown + "DC" emblem was traced to a vector (`public/branding/divine-church-emblem.svg`) from the banner's orange shield. "DIVINE CHURCH" is typeset rather than traced, because the banner lettering was too low-resolution. The emblem is drawn as a CSS mask over a metallic gradient, so any transparent logo uploaded in Settings gets the same gold finish. The gold finish can be switched off for logos that have their own background.

### D-014: Sermon phases — welcome → live → thank-you
- **Welcome**: opening the console shows the Welcome board on the screen: greeting by time of day (Lord's-day greeting on Sundays), live clock, Telugu + English date, "the message will begin shortly", a rotating welcome verse, church name, pastor, address, service time and YouTube (QR code once the link is set). The timer starts with **Begin sermon** or automatically on the first verse, video, title or camera.
- **Thank-you**: **End sermon** switches the screen to the thank-you board (gratitude / live-by-the-Word verses), which stays up until the screen window is closed.
- **Verses**: welcome and ended verses (20 each, in `src/modules/presenter/occasion.ts`) rotate every 40 s, with a different starting verse each day.
- **Profile**: the church profile lives in Settings, seeded from the YouTube banner (`DEFAULT_SETTINGS` in `src/lib/db.ts`). Another church only changes these fields.

### D-015: Prayer screen
- **What**: a **Prayer** scene (console button or **R**) invites the congregation to join in prayer while the pastor or a speaker prays:
  - "ప్రార్థనలో ఏకీభవిద్దాం", with a rotating English line ("Let us join together in prayer", "Let us unite in prayer", …)
  - a gentle request to bow heads, close eyes and join in
  - who is leading (defaults to the pastor; editable)
  - an optional topic (presets in Telugu + English, or typed / converted to Telugu)
  - a slowly rotating prayer verse
- **Look**: a calm visual (candle with a breathing glow) rather than text-heavy slides, so the screen supports the prayer without competing with it.
- **With the camera**: when the camera is the background and "Verses over camera" is on, it shows as a lower third, so people can still see who is praying.
- **Timer**: showing the prayer screen does not start the sermon timer, because opening prayer often comes before the message.

### D-016: Live streaming = OBS (encoder) + our app (YouTube API + OBS remote control)
- **Why not stream from the browser:** web pages can't open the RTMP connection YouTube's live ingest expects. Something on the laptop has to send the video. We chose **OBS**: free and widely used by churches. The alternatives were a paid cloud relay, or our own relay server (WebRTC → RTMP). Building our own encoder app (about 2–3 months) was rejected for now.
- **YouTube:**
  - Google OAuth (`youtube` scope) through `/api/youtube/*`. The refresh token is AES-GCM encrypted (key derived from `AUTH_SECRET`) in an httpOnly cookie scoped to `/api/youtube`, so there is no database.
  - **One reusable stream per channel**, which means a permanent stream key: OBS is configured once, and every weekly broadcast binds to it.
  - Broadcasts are created from the sermon (title, gist, verses, church details, service time), with the monitor stream disabled so they go straight from ready to live.
  - Auto-start is optional (Settings).
  - After **End stream**, chapters are written into the description from the session log (what was shown and when).
- **OBS:** controlled from the browser with obs-websocket v5 (built into OBS 28+) at `ws://127.0.0.1:4455`. The console can push the YouTube key, start/stop streaming, switch scenes (cameras) and mute mics with live meters. The OBS password is stored only on that computer.
- **Limits:**
  - The YouTube connection is per browser (cookie), like the rest of the local-first data (D-002).
  - Google shows an "unverified app" warning until Google reviews the app (only needed for wide distribution).
  - The OAuth app must be **published** ("In production") or tokens expire every 7 days.
  - Chrome may ask once to allow local-network access to reach OBS.
- **Tests:** `tests/e2e/mocks.cjs` provides a fake Google/YouTube and a fake OBS speaking the real v5 protocol. `npm run test:e2e:stream` runs the whole flow.
- **Setup:** docs/STREAMING-SETUP.md.

### D-017: The stream gets its own presentation, rendered inside OBS (Browser Source)
- **Problem:** capturing the Chrome screen window in OBS goes grey whenever the window is hidden, covered, minimised or full screen on another macOS Space (Chrome stops painting windows nobody can see). It also shows the tab and address bars unless the window is full screen.
- **Decision:** OBS renders `/obs-screen` itself as a Browser Source ("Church Presentation", in an OBS scene "Presentation" with the first camera underneath). Settings → Live streaming → **Add presentation to OBS** creates or updates it in one click.
- **How it gets updates:** the console already holds an obs-websocket connection, so it **relays** the presenter protocol to that page with `BroadcastCustomEvent` (envelope `{ app: "divine-presenter-v1", from, msg }`). `transport.ts` gained a relay registry: every transport in the console window also sends to registered relays. No server round-trip; works offline.
- **Differences from the projector:**
  - Camera areas are **transparent**, so OBS's own camera source shows through; verses-over-camera become a real lower third on the stream.
  - The page can't read the console's IndexedDB, so the console sends the church profile (logo, name) as a `brand` message; the page keeps the last frame and profile in its own storage across OBS restarts.
  - **YouTube videos** are mirrored **muted**, kept in step with the projector via `media-sync` (seek when more than ~1 s apart). The sound reaches the stream from Chrome (Application Audio Capture), as before.
  - **Library videos/images** live in the console's browser, so the stream shows a title card (logo + title). Later: serve library files to OBS.
- **Security:** `/obs-screen` is public (OBS has no login). It fetches no church data from the server; it only shows what the console sends over the local obs-websocket. The OBS password rides in the URL `#fragment` (never sent to the server) and is stored only in OBS's scene file on that computer.

### D-018: Line heights sized for Telugu; the presentation re-fits itself to the OBS canvas
- **Telugu spacing:** measured with Noto Sans + Noto Sans Telugu, Telugu strokes below the line (vattulu, e.g. ్థ ద్ద) reach ~0.47em under the baseline while the font reserves only 0.29em. Below a line-height of about 1.72 they get clipped wherever text is cut to its box (truncated text, inputs, select boxes, gold gradient text), and tight lines touch.
  - Text sizes xs–base use line-height 1.75 (lg 1.7, xl 1.65, 2xl 1.55, 3xl 1.45); `leading-tight` is 1.4 and `leading-snug` 1.5; the page default is 1.75.
  - Gold gradient text gets 0.2em vertical padding (the gold is painted only inside the box).
  - Screen verses: Telugu 1.65, English 1.45.
  - English looks slightly airier; the app is Telugu-first.
- **OBS canvas changes:** a source's transform keeps the size it was fitted to. After changing the canvas (e.g. a Mac's 2880×1894 → 1920×1080) the presentation stayed stretched past the frame (cut at the bottom/right). Each time the console connects, it now sets the Browser Source size to the canvas, makes it fill the frame exactly, and re-fits cameras that were fitted full-frame to the old size; hand-positioned items are left alone. Diagnose shows "Fills the frame exactly".
- **The "Presentation" OBS scene is managed by the app:** besides the presentation itself, every camera in that scene is set to fill the whole frame ("cover": fills, crops any overflow; no black border), each time the console connects and on Repair. Otherwise a camera left smaller than the frame makes the verse box / prayer bar hang off the video. Custom layouts (picture-in-picture etc.) belong in other scenes.

### D-019: One sermon page with three modes (Plan → Edit → Live), screens as toggle tools
Agreed with the church (Nov 2026). Replaces the separate sermon editor and live console.
- **Modes on one page** (`/sermons/[id]`):
  - **Plan** (opening a sermon): the whole plan, read-only, with **Edit** and **Start**. Tapping a verse, video or screen previews it on the right without sending anything to the screens or YouTube (rehearsal).
  - **Edit**: the same layout, everything editable in place; **Create sermon** opens straight into Edit. Auto-save + **Save** and **Save & Start**.
  - **Live** (**Start** / **Save & Start**): title-bar indicators, toolbar and screen tabs appear. The Welcome board ("starting shortly") is shown first.
- **Left: the pastor's notes.** Gist, then each point with its notes and its verses + media as tappable tiles (the current point open, others collapsed to one line with chips); general verses at the bottom. No separate verses column. **Pick a verse** opens the Book → Chapter → verse-grid picker (with a quiet type-to-search box) beside the general verses.
- **Toolbar of tools:** Welcome, Prayer ▾, Offering, Notices ▾, Title, Camera, Logo, Blank · Bible version ▾, Size, Overlay. Tapping a tool shows its screen; **tapping the active tool again returns to the previous screen**. ▾ tools open a collapsible sub-menu row.
- **Title bar:** indicators for Presentation window, OBS and YouTube (all off at the start) + timer.
- **Timer:** starts when the screen first moves from the Welcome board to sermon content (verse, camera, title…); runs until **End sermon**. Optional target (e.g. 45 or 60 min) shown as the denominator, set in Settings.
- **Right: screens in tabs.**
  - **OBS · What YouTube sees** (OBS program thumbnail, scenes, mics).
  - **Presentation** (the hall/projector screen): **Open screen window** (a separate window for the second display; indicator turns green when connected) and a **Show camera on the hall screen** checkbox. Unticked: the hall shows verses, prayer and media full-screen, and the Title screen whenever only the camera is going to OBS/YouTube.
- **One stream button:** **Start OBS** (OBS sends to YouTube, broadcast not public yet: check "What YouTube sees") → **Go live** (YouTube public) → after **End sermon** (thank-you board), it becomes **End live** with a **5-minute countdown**, after which the YouTube live ends automatically.
- **Offering screen:** "Tithes & Offerings" message, UPI QR (generated from the UPI ID, works with any UPI app), mobile number, UPI ID and bank account details; which items show is chosen in Settings → Payment.
- **Notices module:** its own page; notices stay active until their date passes, with history kept. In Live, Notices ▾ lists the active ones to tick and show (several together on one board; cycles if many).

### D-020: Dark mode by re-mapping the palette
- **Choice per device:** Light / Dark / System (default System, following the computer's or phone's setting). A sun/moon button in the header and on the sermon page cycles it; Settings → Theme sets it. Stored in `localStorage` (`theme`), applied by a tiny script in `<head>` before the first paint, so there is no white flash.
- **How:** `<html class="dark">` re-maps Tailwind's colour variables instead of adding `dark:` variants to every class:
  - neutral `stone` inverts (light backgrounds become dark, dark text becomes light);
  - for `red`, `amber`, `emerald`, `sky` and `gold`, the pale tints (50–200) become dark tints and the dark text shades (700–950) become light; the accent shades (300–600) stay;
  - cards, panels and inputs use a new `surface` colour (`bg-surface`) instead of `bg-white`: white in light mode, a dark surface in dark mode;
  - the gold buttons keep dark text on the gold gradient.
- **Unchanged:** the presentation screens (hall window, OBS page, previews), the dark screens column of the sermon page and the logo tile are marked `.theme-fixed`, which restores the light palette values so they look identical in both modes.
- **Writing new UI:** use `bg-surface` (not `bg-white`) for panels, and stone/gold shades as usual; avoid `text-white` on stone backgrounds (use `text-stone-50`, which flips with them).

### D-021: Church team: Supabase sign-in, roles, and offline-first sync
- **Why:** several team members on their own devices need the same sermons, media, notices and settings. Until now all data lived only in the browser that created it.
- **Backend:** the church's existing Supabase project, which already had a church-wide schema (people, groups, events, prayer, donations, `user_roles` with `app_role`, `invitations`, `accept_invitation`, `create_church`, RLS helpers in `private`). The sermon module **builds on it** (one database for all modules) and adds `sermons`, `sermon_media`, `notices`, `sermon_sessions`, `sermon_settings` plus the private storage bucket `sermon-media` (`<church_id>/<file id>`). Every table is scoped by `church_id` with row-level security.
- **Roles** (sermon module → existing church roles):

  | Module role | Church role(s) | May |
  |---|---|---|
  | Admin | `super_admin` | everything, incl. Team, church settings, payment, YouTube |
  | Planner / Editor | `pastor`, `office_admin` (granted as `office_admin`) | create/edit sermons, media, notices; invite operators/viewers |
  | Operator | `media_team` | run live (screens, OBS, YouTube), record sessions |
  | Viewer | any member | read |

  The database enforces this (`private.can_edit_sermons`, `private.can_run_live`, admin-only settings). The interface hides what a role can't do. A church always keeps at least one admin (existing trigger).
- **Sign-in:** Supabase Auth with **Google** and **email + password** (reset by email). `proxy.ts` refreshes and verifies the session cookie (`@supabase/ssr`) and keeps signed-out visitors out. Public: `/login`, `/auth/callback`, `/invite/<token>`, privacy/terms, `/obs-screen`.
- **Invite-only:** the Team page creates an `invitations` row (email + role). The link `/invite/<token>` works only for that email (checked by `accept_invitation`) and expires in 14 days. It's shared by **Copy link**, **WhatsApp**, or the admin's own email app (`mailto:`). Supabase's built-in mailer only reaches the project's own team members until a custom SMTP server is set, so the app doesn't depend on it. Anyone else who signs in sees "not on the church team yet".
- **First admin:** signs in, then "Set up the church" with the one-time `SETUP_CODE` (server env). `/api/setup` calls `create_church` as that person.
- **Sync (offline-first):** the UI keeps using IndexedDB (Dexie), so nothing in the screens changed and a service can run with no internet. Dexie hooks queue every local change in `outbox` (one entry per record, latest wins); `src/lib/sync/engine.ts` pushes them when online, pulls changes since the last sync, and applies realtime updates from other devices. The last write wins, and local changes still waiting in the queue are kept. Media files are uploaded to storage and downloaded on first use on another device (`getMediaBlob`). On the first sync of a device, data that exists only locally (sermons planned before sign-in existed) is uploaded. A device switching church starts clean.
- **Per device, not per church:** theme, app language (the church sets the default), OBS connection. (The YouTube connection moved to the church in D-022.)
- **Tests:** the isolated "E2E Test Church" with accounts `e2e-<admin|editor|operator|viewer|outsider|invitee>@example.com` (created directly in the database, so no emails are sent). `tests/e2e/supa.cjs` signs in and resets that church's data; `npm run test:e2e:team` covers invite → accept → roles → live sync → offline → removal.
- **Next:** custom SMTP (Brevo) for invitation emails; per-module audit of who changed what (the `audit_log` table exists).

## D-022 — One YouTube connection per church, plus in-app setup guides (2026-11-30)
- **Problem:** the YouTube connection lived in an encrypted cookie in one browser. Every operator had to connect the channel on their own computer, which also meant knowing the channel's Google password.
- **Decision:** the Admin connects the channel once. It's stored per church in `church_youtube` (Supabase): the Google refresh token is AES-GCM encrypted by the app server with `AUTH_SECRET` before it's saved (column `sealed`), next to the channel's public details and the permanent stream id.
  - **Read:** only roles that run a service (Admin, Planner/Editor, Operator; `private.can_run_live`). The server reads the row *as the signed-in member*, so RLS decides who may use it; viewers and outsiders get nothing, and the database never holds a readable token.
  - **Write:** connect, reconnect and disconnect are Admin-only (RLS and the routes). Operators may only record the permanent stream id the first time it's created (`set_youtube_stream`, security definer, checks `can_run_live`).
  - **Access tokens** are not stored: each server instance keeps them in memory and refreshes from the refresh token when they expire.
  - **Which church:** the routes use the member's church (`x-church-id` header from the device's synced church, checked against their roles).
  - **Moving over:** the first time an Admin opens Settings or a live sermon, a channel connected in that browser the old way (cookie) is moved to the church and the cookie is deleted.
- **Rejected:** a service-role key on the server (would bypass RLS for every YouTube call); storing the token in plain text behind RLS (one leaked row = channel access).
- **Setup guides in the app:** a "How to connect" (?) next to the YouTube and OBS options, in Settings and in the live console, opens a step-by-step guide (English/Telugu) written for the reader's role. The Admin sees how to connect the channel; others see how to check it's connected and go live; everyone who runs a service gets the OBS steps. While a guide is open, the console's keyboard shortcuts are paused. `docs/STREAMING-SETUP.md` stays the long version.
  - **Guides are for church users only:** no links to repository docs and no server or developer setup (Google Cloud, Vercel variables). When something only the app's maintainer can fix (e.g. YouTube not switched on for the app), the guide says to contact the person who looks after the app; Operators and Editors are told to ask their Admin.

## D-023 — Name menu and member profiles (2026-11-30)
- **Name menu (top right):** the person's photo (or initials) and display name open **Profile · Theme ▸ · Language ▸ · Sign out**. Theme (Light / Dark / System) and language (English / తెలుగు) open their choices inside the menu and stay per device. They moved out of the header and out of Settings; the sermon page's title bar has the same menu (photo only).
- **Profile page** (`/profile`; `/account` redirects, so older links and password-reset emails still work): first name, last name, display name, photo, email, mobile, password, church and role.
  - **Stored** on the church's existing `people` row for the member (`first_name`, `last_name`, `preferred_name` = display name, `phone`, `photo_path`, `email`), written through `save_my_profile` (security definer). It creates the row for members who joined by invitation, since only staff may insert into `people` directly.
  - **Photo:** cropped to a square and shrunk to 320 px JPEG in the browser, uploaded to the private `avatars` bucket at `<user_id>/<time>.jpg`, and shown with signed links. You manage your own folder; anyone who shares a church with you can view it (`private.shares_church`). A new photo is saved straight away; the old file is deleted. **Default: initials in capitals** (first letters of the first and last words; a Telugu letter stays whole with its vowel sign).
  - **Who sees what:** `team_profiles(church)` returns names and photos to every member, and email and mobile only to the Admin (and to yourself).
  - **Email:** shown as verified (sign-up already confirms it; Google is verified). Changing it sends a **6-digit code** to the new address (`updateUser({email})` → `verifyOtp(type: "email_change")`). With Supabase's *secure email change* a code also goes to the current address, and the page then asks for that one too. The link in the email works as well. The code shows in emails only once the Supabase email templates include `{{ .Token }}` (part of the Brevo setup).
  - **Mobile:** saved in international form (10-digit Indian numbers get +91) and marked **not verified yet**. SMS verification waits for an SMS provider (in India, DLT registration or a provider with pre-registered templates); it will use Supabase's phone change (`phone_confirmed_at`).
- **Session:** loads can overlap (sign-in events, a save that reloads); only the most recently started one may update the screen, so an older answer can't undo a just-saved profile.
- **Google picture (added the same day):** read from the member's Google sign-in identity (`auth.identities.identity_data.avatar_url`), which Supabase fills from Google, and **not** from `user_metadata`, which members can edit (that would let anyone show the team an arbitrary web address). `team_profiles` returns it as `google_photo`; an uploaded photo always wins; if the picture fails to load, initials show. Requested with no referrer, since Google picture links can refuse requests that send one.

## D-024 — Five sample sermons for demos and testing (2026-11-30)
- **"Add sample sermon"** adds the **next sample not yet in the library**, so the same one is never added twice. There are five, each a different topic (Faith in the Storm, The Power of Prayer, The Prodigal Son, The Birth of Christ, The Good Shepherd), in Telugu and English, with points, notes and verses. Unit tests check that every verse exists.
- **How "already added" is known:** each sample carries `sampleKey` (`sample-1` … `sample-5`), which syncs with the sermon, so the whole team shares the count. A sample renamed or edited still counts. A sample added before keys existed is recognised by its title. Deleting a sample makes that one available again.
- **No double adds:** checking and adding happen in one IndexedDB transaction, so a quick double click can't add a sample twice.
- **Dates:** sample 1 is today (ready to try at once); the others fall on real Sundays around today (next Sunday, last Sunday, two Sundays ago), and the Christmas sermon on the coming 25 December. So Today, Upcoming and Past all show something, and past ones are marked Delivered.
- **When all five are there:** the button shows `5/5` and is disabled. A tooltip (on a wrapper, because browsers don't show tooltips on disabled buttons) and a short line under it say all five are added and that deleting one lets it be added again.

## D-025 — Phones and tablets (2026-12-01)
- **Sermon page on a phone** (narrower than 768 px, or shorter than 500 px when held sideways): its own compact layout, `CompactSession`.
  - **Header:** one line (back · title · timer · you · Start / Edit or ⋮).
  - **Status strip (live):** the three lights as one button, the stream button, and **End sermon** when the screen is at least 380 px wide. Narrower phones put End sermon in ⋮. In landscape the strip sits inside the header to save height.
  - **Tools:** one row that scrolls sideways.
  - **Notes:** most of the screen.
  - **Bottom bar:** ◀ · a live thumbnail and the name of what's on screen (tap it to open **Screens · OBS · YouTube** as a panel from the bottom) · **NEXT ▶** showing what it will show next.
  - **Preview question settled:** a small live thumbnail is always visible in the bottom bar, and the full screens open on tap. The notes keep the space and the pastor still sees what the congregation sees.
- **Tablet** (768–1023 px): the desktop layout, with notes and screens **side by side** (not stacked); the header wraps instead of squeezing the title; verse tiles size to the space.
- **Other pages on phones:** a **bottom tab bar** with labels (Sermons, Library, Notices, Team, Settings). It lives outside the header on purpose: the header's blur would otherwise pin a fixed bar to the header. The top bar keeps the logo, sync status and the name menu. Tablets show the links in the header (icons, with labels from 1024 px).
- **No page may be wider than the screen.** A phone then zooms the whole page out (which hid the tab bar below the screen). The cause was grids whose single column sized itself to its content (a long title cut off with "…" made the card 480 px wide). All such grids now use `grid-cols-1` (a column that follows the screen width). The mobile test checks that the layout width equals the screen width on every page.
- **Comfort:**
  - **Full screen height:** pages use the *visible* height (`100dvh`), so the bottom bar isn't hidden behind the phone browser's address bar.
  - **The notch and home bar:** content is padded with the safe-area insets (`viewport-fit=cover`).
  - **Bigger touch targets:** on touch screens, checkboxes and small buttons get bigger.
  - **Screen stays awake:** during a live service the screen doesn't dim or lock (Wake Lock, taken again when the tab comes back into view).
- **Tests:** `npm run test:e2e:mobile` — phone portrait and landscape, a narrow phone and a tablet, with screenshots.

## D-026 — Invite by link or QR code, with any email (2026-12-01)
- **Two ways to invite** on the Team page:
  - **Link / QR code** (the default): for one named person ("Who is it for?", e.g. Brother Daniel) and a role. Whoever opens it first and signs in — with **any** email address or Google account — joins with that role.
  - **By email**: works only for that email address (unchanged).
- **Why:** many members use a different email for Google than the one the admin knows, or none the admin knows at all. Sharing on WhatsApp or showing a QR code in person is how the team actually communicates.
- **Safety, since anyone holding an open link could use it:**
  - **Single use:** the first acceptance uses it up. Opening it again says "already been used".
  - **Shorter life:** 7 days instead of 14.
  - **Listed by name** under "Waiting to join", where it can be cancelled any time.
  - **Not wasted by members:** someone who is already on the team is told so, and the link stays unused.
  - The token is 48 random hex characters, as before.
- **Database:**
  - `invitations` gains `open` (boolean) and `label` (who it's for). The rule "email or phone required" becomes "email, phone, or an open link".
  - `accept_invitation` skips the email check for open links, refuses current members, and starts the new member's profile with the label as their name (they can change it on their Profile).
- **Invite page:** before signing in, it shows which church, role and person the link is for, through `invitation_preview(token)`. Only someone holding the link can call it, and it reveals nothing else. For open links it says "sign in with Google or any email". A used, expired or cancelled link gets a clear message instead of a sign-in form.
- **QR code:** made in the browser from the link (no outside service). It can be downloaded as a PNG to print or send.

## D-027 — Version 1.0.0 saved, and how to go back (2026-12-01)
- **Code:** commit `735a3d0` is pinned by the branch `release/v1.0.0`. This session couldn't create tags or releases on GitHub, so the official `v1.0.0` tag and release are a one-time manual step (docs/RESTORE-V1.md, part G).
- **Live build:** Vercel deployment `dpl_79rLgnbcEBB9xataTd8QXsdJVtur`. Rolling back to it (Promote / Instant Rollback) is the fastest fix for a bad update.
- **Database structure:**
  - All 11 migrations are now in `supabase/migrations/`, including the six church-wide ones that existed only inside Supabase.
  - Each file is byte-identical to what was applied (md5 checked against `supabase_migrations.schema_migrations`).
  - Every function, table, access rule and bucket in the live database is defined in those files.
  - Rule from now on: migration files are kept exactly as applied; explanations live here, not as comments.
- **Data:**
  - A snapshot file of Divine Church's data was taken directly from the database and verified against database checksums, then given to the Admin.
  - It is never committed: the repository is **public** and the data holds personal details. `.gitignore` blocks `backups/` and `*-data-*.json`.
  - `scripts/backup/restore.mjs` puts a snapshot back. It checks first and writes only with `--apply`; it adds or updates rows and never deletes. It skips team roles whose accounts don't exist in the target project.
  - `scripts/backup/export.mjs` takes a new snapshot.
  - Both read the Supabase secret key from the environment only.
- **Not covered automatically:** uploaded files (Storage) and secret settings (Vercel and Supabase). The guide explains how to keep and restore them.

## D-028 — Church website at the main address, team app under /app (2026-12-01)
- **Addresses:**
  - **The website is the main address** (`/`): what visitors and members see first.
  - **The team app moves to `/app`** (`/app`, `/app/sermons/<id>`, `/app/team` …). "Sign in" on the website leads to the app.
  - **Subdomain later:** once the church buys a domain, `divinechurch.<tld>` serves the website and `app.divinechurch.<tld>` serves the app. The proxy maps the subdomain onto `/app`, so no page moves again. A free `vercel.app` address can't have its own subdomains, so until then the app lives at `/app`.
  - **Old links keep working:** `/team`, `/settings`, `/library`, `/profile` and `/sermons/<sermon id>` redirect to their `/app` versions. `/sermons` and `/notices` become website pages; the team's versions are at `/app` and `/app/notices`.
  - **Unchanged:** `/login`, `/invite/…`, `/present/…`, `/display`, `/obs-screen` (already set up in OBS), `/privacy`, `/terms`.
- **Phase 1 (this build):**
  - **Public pages, English and Telugu:** Home, About, Visit us (service times, address, map, contact), Sermons, Live, Notices, Events, Prayer request, Give.
  - **Editing in the app** (new **Website** tab): every page's text in English and Telugu, **Save draft → Preview → Publish**, and a history to restore an earlier version.
  - **Website roles:** **Website editor** writes drafts; **Website publisher** also puts them live. Admin and Editor can do both.
  - **Phase 2 (later):** community "Sign in with Google" on the website, members-only pages, gallery and blog.
- **What comes from where:**
  - **Page text** (Home, About, Visit, Give intro, footer): new `site_content` table, one row per page, with `draft` and `published` versions. Every publish is kept in `site_revisions`.
  - **Sermons and notices:** from the sermon module, only those marked **"Show on website"**. Sermons show their YouTube recording when there is one.
  - **Events:** for now the website's Notices page (notices with a date are the church's events). The church-wide `events` table has no screens in the app yet; it joins the website when it does.
  - **Give:** the UPI and bank details already in Settings (used on the Offering screen).
  - **Prayer requests:** the public form writes to the existing `prayer_requests` table, visible only to the prayer team and pastors. It has spam checks: length limits, a hidden trap field, and a limit per visitor.
- **Speed and safety:**
  - Public pages are built once and cached. Publishing refreshes them within seconds.
  - Visitors never read tables directly: one database function returns only published content, and nothing personal.
  - Preview shows drafts only to signed-in website editors.
- **Which church:** the site shows the church set in `SITE_CHURCH` (default `divine-church`). For the multi-church product (roadmap item 5), each church's own domain will pick its church. The preview shows the signed-in editor's own church.
- **Prayer requests screen:** the website's form needed somewhere to be read, so the app gains **Prayer requests** (`/app/prayer`) for Admin, Pastor and a new **Prayer team** tick on the Team page (the database already limited reading to these roles). Each request gets a status: New → Praying → Answered / Closed.
- **Phones:** with more than five tabs, the tab bar shows four and **More** opens the rest.
- **Starting text:** written for the church in English and Telugu (Bible verses taken from the app's own Telugu OV and English BSB). Parts with nothing written (Our story, About the pastor, Directions) stay hidden until filled in. The Telugu needs a native speaker's review before launch (with the rest of the Telugu text, roadmap).

## D-029 — Website in English, verses Telugu first; navy & gold look (2026-12-01)
- **Language:** the website is in English: menus, page titles, buttons and page text. The language switch is gone.
  - **Bible verses** are the exception: Telugu first, English underneath in smaller italic type, with both references (as on the church screens). Verse fields in the Website tab have a Telugu and an English box; every other field is English only.
  - The Telugu church name appears under the English one in the header, hero and footer.
  - Verse fields: Home "Verse of welcome", Give "Verse" (replaces the free-text note), Whole website "Footer verse" (replaces the footer text). Starting verses are taken from the app's Telugu OV and English BSB Bibles.
- **Look:** deep navy (hero bands, footer) with ivory and white pages, and **one solid brass accent** for the main buttons and small labels. No gradients anywhere on the website, including the emblem (solid brass).
  - Headings in Playfair Display (sentence case); body in Noto Sans; Telugu verses in Noto Serif Telugu. The two new fonts load only on the website.
  - Buttons are rounded and flat: brass with navy text (main action), outlined (second action).
  - The website is always light, whatever theme a team member uses in the app.
- `<html lang>` is now `en` (the website's language).

## D-030 — Website photos, bilingual About, social links and the YouTube channel (2026-12-01)
- **Photos:** the Website tab uploads photos for the Home banner, the About page (church photo, pastor's portrait) and the Visit page (the venue).
  - They are shrunk in the browser (longest side 2000 px, JPEG) and stored in a **public** storage bucket, `site-media/<church id>/…`. Only that church's website editors can upload, replace or delete them; anyone can view them, as for any website image.
  - The Home banner sits behind the main heading with a solid navy layer over it, so the text stays readable.
- **About page in English and Telugu:** rewritten around why the church began: to be true to God's Word, and a community built the way the Holy Spirit built the first church in Acts 2. It covers:
  - why the church began;
  - God's Word, with Psalm 119:105;
  - community like the first church, with Acts 2:42;
  - the seven marks of Acts 2:42-47: the Word, fellowship, breaking of bread, prayer, generosity, worship and welcome;
  - what we believe, our story and the pastor.
  - **Layout:** the Telugu sits beside the English in two columns on computers and tablets, so readers of either language can follow the same section. On phones the Telugu follows in a tinted panel. Lists pair each English line with its Telugu line.
  - The Telugu is a first draft and needs a native speaker's review. Verses are taken from the app's Telugu OV and English BSB Bibles.
- **Social links:** YouTube, Facebook, Instagram, WhatsApp and X links are set in the Website tab (Whole website) and shown as icons in the footer. YouTube defaults to the channel connected in Settings. Icons come from `simple-icons` (CC0).
- **YouTube channel on the website:**
  - **Source:** the channel the Admin connected in Settings → Live streaming (D-022). The website server reads that connection with the Supabase secret key, which Vercel already holds, so no new API key is needed. Without it, for example on a developer's computer, the pages fall back to the sermons in the app.
  - **Sermons:** every recorded live stream from the channel, newest first, up to the latest 200 uploads. Each card opens the video on YouTube. Ordinary long videos are shown when the channel has no streams.
  - **Home:**
    - The live stream, else the next scheduled stream, else the latest sermon, as a large card.
    - A **Shorts** row: the latest Shorts or the most watched, 4 to 12 of them, or switched off (Website tab → Whole website).
    - The YouTube API doesn't mark Shorts, so videos of 3 minutes or less (YouTube's limit for Shorts) that aren't streams count as Shorts.
  - **Live:**
    - While a stream is live, or scheduled next, its player is embedded with that service's day, date and start time in Indian time.
    - When the broadcast was created from a sermon in the app, the page also shows that sermon's title, speaker, service and verses (Telugu first) and summary.
    - Otherwise it says "not live right now" and shows the latest sermon.
    - The page checks again every minute while it is open.
  - **Freshness and cost:** the 50 newest uploads are refreshed every 2 minutes (2 API units) and the archive every hour (8 units). This stays well under YouTube's 10,000 units a day.
  - **Sermon details on the website:** `public_site` now also returns the details of sermons streamed **publicly** on YouTube (title, speaker, service, verses, summary), whether or not they are ticked "on the website", because their broadcasts are already public. Unlisted and private broadcasts are not included.
- **Editor:** a page's fields stay locked until that page's saved text has loaded, so typing is never overwritten.

## D-031 — Venue from a Google Maps link; notices with banners and buttons (2026-12-01)
- **Venue (Website tab → Visit):** paste the venue's Google Maps link and press **Fetch**. The app reads the place's **pin**, **name** and **address** and fills them in. After a check, publishing puts them on the website.
  - Short links (`maps.app.goo.gl/…`) are followed step by step on the server. Each step must be a Google Maps address (`google.<country>`, `maps.app.goo.gl`, …), so the feature can't be used to fetch other sites. Only signed-in team members can use it.
  - The name and address come from the place's page title when Google serves it, else from the link itself. The pin comes from the place's own coordinates (`!3d…!4d…`) rather than the map's centre.
  - **Directions:** Google Maps doesn't provide written directions without a paid API, so the website offers **Get directions**, which opens Google Maps' route from the visitor's own location to the pin. The "Directions and parking" text stays for the church's own notes (landmarks, floor, parking).
  - **One place everywhere:** the Home address card, the Visit page (map on the pin, Get directions, Open in Google Maps) and the footer address (with a pin icon) all use this venue. Without it, they use the address in Settings.
- **External links:** every link that leaves the website (Google Maps, WhatsApp, YouTube, Meet, social media) opens in a new tab and is marked ↗, with "opens in a new tab" for screen readers.
- **Notices:**
  - Each notice can have a **banner** (16:9 photo, uploaded in the app) and a **button** (link plus text).
  - A Google Meet link becomes "Join on Google Meet" and a Google Maps link becomes "Get directions" when no text is given.
  - The website's Notices page shows each notice with its whole banner (never cropped), the details, a **When** panel and the button.
  - Dates read as a range when a notice has a "show until" date ("1 – 31 December 2026 · 7:30 PM").
  - `public_site` returns the banner and link (migration `notice_banners`).
- **Banners made for the church:** "Year-End Prayers" and "Divine Christmas Celebrations 2026".
  - They are designed in the website's navy and gold, with the Telugu titles and a verse (Psalm 65:11 and Luke 2:11, from the app's Bibles). They are rendered as 1600 × 900 images, so their text is exact; AI-generated images often garble text, especially Telugu.
  - They are stored with the website (`public/banners/`). New banners can be uploaded from the Notices screen.

## D-032 — Notices side by side; the venue from Google Maps' embed code (2026-12-02)
- **Notice cards:** on the Notices page and Home, the banner sits on the left and the text beside it (title, Telugu title, dates, details, button). On phones they stack. Home shows up to three notices, one per row.
- **Banners are 2:1** (1600 × 800), shown whole, never cropped. Their text is large and short (title, Telugu title, time, date range, place or "Google Meet"), so it stays readable at half the page width. Verses and longer text belong in the notice's details. Both church banners were redrawn this way, and the upload hint in the Notices screen says 2:1.
- **Venue from the embed code (Website tab → Visit):** Google Maps' **Share → Embed a map → Copy HTML** can be pasted into "Map on the website".
  - The app reads the code without going online. It takes the map's address (only `google.<country>/maps/embed`), the place's name, its pin and its listing id (CID).
  - The website's map shows exactly that embedded map.
  - **Open in Google Maps** (Home, Visit and the footer) opens the church's own share link when one was pasted, else the listing from the CID, else a search for the pin.
  - **Get directions** routes to the pin.
- **The address shows even without a street address:** the venue's name is shown (and used for `{address}` in texts) when neither Visit nor Settings has an address.
- **Divine Church's Visit page** was set from the links the church sent: the share link, the embed code, "The Skyvue Restaurant & Banquet Hall", and its pin and listing. The street address is still the one in Settings.

## D-033 — YouTube on the website: its own channels, fixed slots, Shorts settings (2026-12-02)
- **The website no longer depends on the account connected for live streaming.**
  - It reads public videos with a Google API key (`YOUTUBE_API_KEY` on the server, see TEAM-SETUP step 5). Without the key, it borrows the connection's token, which can read any public channel too.
  - Live streaming (creating broadcasts, stream keys) still uses the connected account, because only the channel owner may do that.
- **Channels (Website tab → Whole website → "YouTube on the website"):**
  - **Main channel** (link or @handle; else the connected channel): its recorded live streams fill Sermons, its live stream the Live page, its latest sermon the Home page. The footer and "See all on YouTube" links point to it.
  - **Shorts**: from the connected channel, the main channel and up to 10 more channels listed in the Website tab. They are merged newest first (or by views), each once, and labelled with their channel when more than one channel appears.
  - A @handle is looked up once a day (1 unit).
- **Fixed slots.** Each slot is Automatic or fixed to a video, picked from the channels' lists or pasted as a link (any public video).
  - **Home featured video:** Automatic shows the live stream, else the next scheduled stream, else the latest sermon. A fixed video stays until it is set back to Automatic. While the church is live, the live stream still takes the slot.
  - **Shorts row:** one slot per Short shown. Automatic slots take the next Shorts, skipping any fixed elsewhere.
  - A fixed video that YouTube no longer has (deleted or made private) gives its slot back to Automatic.
  - Slots are stored with the page (`featuredPin`, `shortsPins`: ids by position), so they go through draft, preview and publish like any other change.
- **Shorts length:** YouTube's API doesn't mark Shorts. Videos that weren't live streams count as Shorts up to a set length: 1, 2, 3, 5 or 10 minutes, default **5**.
- **How often:**
  - **Shorts** are fetched again every 30 minutes, 1, 2, 6 or 12 hours, or once a day. The default is **every hour**.
  - **Main channel:** the newest uploads are still checked every 2 minutes, so a live service appears on the Live page straight away, and its archive hourly.
  - Cost per day: about 1,650 units for the main channel, plus about 190 for each Shorts channel at hourly. YouTube allows 10,000 free units a day.
- **Preview:** `/site-preview` waits for the request (`connection()`) before reading the editor's session. This removes a "Date.now() while prerendering" log on every preview.

## D-034 — Themes for the website and the app, festivals on the church calendar (2026-12-16)
- **Settings → Themes** (admins). The website and the app share one choice, or each has its own. Each choice has:
  - an **everyday look**: Navy & gold (the classic look, unchanged), Royal purple, Olive & cream, Burgundy or Deep teal;
  - **Change with festivals and seasons** (on by default);
  - **Fix a theme**: any theme, everyday or festival, optionally until a day, after which it goes back to Automatic.
- **Festivals and seasons** (each can be switched off): New Year (Watch Night 31 Dec and 1 Jan), Epiphany, Lent (from Ash Wednesday), Palm Sunday, Holy Week (Maundy Thursday its own day), Passover, Good Friday (and Holy Saturday), Easter (Easter Sunday and its week), Ascension, Pentecost, Reformation Day, Harvest Festival, Church anniversary, Holy Communion Sunday, Advent and Christmas.
  - **Moving dates are worked out**, not typed: Easter by the Gregorian computus (Lent, Holy Week, Ascension, Pentecost from it), Passover (15–22 Nisan) by Gauss's formula, Advent from Christmas. `src/lib/themes/calendar.ts`, checked against known dates in unit tests.
  - **Church-set dates**: Holy Communion on the 1st (default), 2nd, 3rd, 4th or last Sunday, with changes for any month (another day, or none that month); Harvest Festival (a date, 1–7 days, optionally every year); the day the church was founded (the anniversary greets "Celebrating N years").
  - **Christmas look starts** on 1 December (default; common in Indian churches), on Advent Sunday, or on Christmas Eve with the Advent theme before it. Christmas runs to 5 January.
  - **Overlaps:** special days beat seasons. Good Friday > Easter Sunday > Christmas Eve–26 Dec > Palm Sunday > Maundy Thursday > New Year > Anniversary > Ascension, Pentecost > Harvest > Epiphany > Holy Communion > Reformation > Passover > Easter week > Holy Week > Ash Wednesday > Christmas season > Lent, Advent. So Holy Communion shows on its Sunday in Lent or the Christmas season, and Passover on the days it isn't Holy Week's main days.
- **What a theme changes:**
  - **Website:** the navy, brass, ivory and parchment colours (mixed in CSS from three base colours per theme, so a theme needs no CSS of its own); for festivals, a greeting strip above the header (English and Telugu, can be turned off) and large faint art in the Home hero (star, palm, cross, sunrise, flame…).
  - **App:** the gold accent (buttons, active tabs, highlights), in light and dark mode, with a small festival badge in the header. The logo, the wordmark and the presentation screens keep the church's gold.
- **Where "today" comes from:** the website uses the church's time zone (`public_site` now returns `today`, and the theme settings, which hold nothing private); the app uses the device's date and checks again every 10 minutes. The app remembers its last colours so the next visit paints in them at once (boot script, `/app` only).
- **Preview:** "Preview website" opens `/site-preview?theme=<id>`. Saved changes reach the public website within a few minutes (its cache).
- Greetings in Telugu need the church's review.
- **Cheerful pass (2026-12-18):** brighter, more saturated base colours for every theme (Good Friday and Lent stay sober, only a little lighter). The website's hero, page headers, visit band and sermon header glow (a gradient from the theme colour, with soft light from the accent and festival colours) instead of flat near-black navy; the festival art is brighter and drifts slowly (still with reduced motion; fainter on phones so it doesn't cross the text). The greeting strip picks its text colour: white on deep festival colours, dark text on bright ones (gold, sky blue, orange), chosen by `isLightColour()` so every theme reads at 5:1 or better.
