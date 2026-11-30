# Roadmap

Legend: ✅ done · 🟡 partial · ⬜ not started

## Phase 0: Foundation ✅
- ✅ Next.js app, module folders (`src/modules/<module>`), docs and decision log
- ✅ Bible import pipeline: 8 translations in Telugu and English, compact per-book JSON
- ✅ Reference parser for Telugu and English names and abbreviations, with tests
- ✅ App interface in English and Telugu (switch in the header)
- ✅ Every record has `churchId`, ready for multiple churches
- ⬜ **Native-speaker review of the Telugu interface strings** (`src/lib/i18n/dictionary.ts`) and short book names

## Phase 1: Sermon planner ✅
- ✅ Sermon details: topic, date, service, speaker, status, gist, translations
- ✅ Pointers (outline) with notes and optional minutes; reorder and delete
- ✅ Verses: typed (TE/EN) or selected, with live bilingual preview, attached to a pointer or "general"
- ✅ Media library: upload video or image (stored offline), YouTube links with start/end trim
- ✅ Duplicate and delete sermons; sample sermon
- ✅ Verse picker v2: testament-grouped books, chapter, tap-a-verse grid with ranges (D-012)
- ✅ Save button + visible auto-save status; "Save & Start now"; collapsible pointer tiles
- ✅ Telugu transliteration ("తెలుగులో మార్చు") for topic, gist, pointers, notes (D-011)
- ⬜ Series (group sermons), sermon templates
- ⬜ Search and filter in the sermon library (by book, speaker, series)

## Phase 2: Live console + display ✅ (single computer)
- ✅ Console: pointers and notes, verse buttons, slide paging, quick verse, media buttons, live monitor, timer
- ✅ Console v2: verse count + clickable verse chips on each pointer; general verses in their own section; "Pick a verse" (book → chapter → verse) to show any verse on the spot
- ✅ Display window: verses (both / Telugu / English), auto-fitted text, title, logo, blank
- ✅ Videos (offline files), images, YouTube (needs internet); play, pause, restart, stop; back to the background when a clip ends
- ✅ Keyboard and clicker shortcuts; font size control
- ✅ Failsafes: the display recovers after reload; the console recovers after reload; the newest action always wins
- ✅ Session log (what was shown and when) for each delivered sermon
- 🟡 Camera: one camera, as a scene or as the background with verses over it. Uses USB webcams or HDMI capture devices
- ✅ Rehearsal: Plan mode previews without sending anything; "Up next" shows what → will show (D-019)
- ✅ Church branding: gold emblem + wordmark, white & gold app theme, uploadable logo (D-013)
- ✅ Welcome board before the sermon and thank-you board after it, with clock, date, greeting, rotating verses, pastor, address, YouTube QR (D-014)
- ✅ Prayer screen: invitation to join in prayer, leader, topic presets, prayer verse; lower third over camera (D-015)
- ⬜ Plan prayer moments in the sermon planner (topic + leader per pointer)
- ⬜ YouTube channel link (needed for the QR code), plus optional co-pastor/leader names
- ⬜ **Offline app start**: a service worker so the app opens with no internet. Bibles and media already work offline; the app pages need the local server, which is fine when running `npm start` on the church laptop
- ⬜ Window Management permission prompt and guidance for placing the screen window automatically

## Phase 2b: One sermon page (D-019) ✅ (desktop)
- ✅ Plan / Edit / Live modes on one page; create sermon in the same layout
- ✅ Notes with each point's verses + media inline; general verses; verse picker with quiet search
- ✅ Toolbar of toggle tools with sub-menus (Prayer, Offering, Notices, Title, Camera, Logo, Blank, Bible, Size, Overlay)
- ✅ Title-bar indicators (Presentation, OBS, YouTube) + timer from the first sermon screen, optional target
- ✅ Screen tabs: What YouTube sees (OBS) · Presentation (open window + hall camera option)
- ✅ Stream button: Start OBS → Go live → End live (auto after 5 min once the sermon ends)
- ✅ Offering screen + Settings → Payment (UPI QR, mobile, UPI ID, bank details, choose what shows)
- ✅ Notices module (active until their date, history) + Notices screen
- ✅ Dark mode: Light / Dark / System per device (D-020)
- ⬜ Next: tablet, then phone layouts (the pastor uses a phone today). Decided so far:
  - The phone is mostly held **upright (portrait)**; support **landscape** too (e.g. resting on the pulpit).
  - **End sermon** sits on the screen when there's room, otherwise in the ⋮ menu.
  - Wireframe idea: a bottom dock (◀ / NEXT ▶), a tools row, and Screens / OBS / YouTube in bottom sheets.

## Phase 2c: Church team (D-021) ✅
- ✅ Sign-in with Google or email + password (Supabase); invite-only access
- ✅ Roles: Admin, Planner/Editor, Operator, Viewer (built on the church-wide roles), enforced by the database
- ✅ Team page: invite by link (WhatsApp / email app / copy), change roles, remove
- ✅ Shared church data with offline-first sync (sermons, media + files, notices, settings, sessions); live updates between devices
- ✅ YouTube connection stored per church on the server; the Admin connects once, the team uses it (D-022)
- ✅ "How to connect" step-by-step guides for YouTube and OBS, by role (D-022)
- ✅ Name menu (Profile · Theme · Language · Sign out) and profile page: name, display name, photo (initials by default), email change with a code, mobile, password (D-023)
- ⬜ **Mobile number verification by SMS code**: choose a provider (Twilio Verify uses its own approved templates; Brevo SMS / MSG91 need DLT registration in India), then verify with Supabase phone change
- ⬜ **Next: email through Brevo** (or similar) as Supabase's custom SMTP, so sign-up confirmations, password resets and invitations are sent reliably (Supabase's built-in mailer is limited to a few emails an hour). Email templates in church branding, with the 6-digit `{{ .Token }}` code for email changes; then "Send invitation by email" from the Team page. Step-by-step: `docs/EMAIL-SETUP.md`
- ⬜ Who changed what (audit) for sermons

## Phase 3: Cameras & livestream
- ✅ YouTube connection: schedule broadcasts from sermons, permanent stream key, go live / end, viewers, auto chapters (D-016)
- ⬜ **Next: stream to several platforms at once** (Facebook, Instagram, …). Options to decide between:
  - OBS sends one stream to a relay service (e.g. Restream) that fans it out; simplest, monthly fee, one upload from church.
  - OBS's multiple-outputs plugin (or OBS's own multitrack features) sends a separate stream to each platform; free, but each platform uses its own upload bandwidth.
  - Facebook: the Live Video API can create the broadcast and go live from the app, like YouTube. Instagram has no public go-live API; it takes a stream key from Instagram's Live Producer (desktop), so it's always a manual key or a relay service.
- ✅ OBS remote control: push key, start/stop, scene (camera) buttons, mic mute + level meters
- ⬜ Map console actions to OBS scenes automatically (e.g. verse → "Screen + Pulpit")
- ✅ Stream presentation rendered inside OBS (Browser Source): clean 1080p, never grey, verses as a lower third over the OBS camera (D-017)
- ⬜ Library videos/images on the stream (today a title card; YouTube videos are mirrored)
- ⬜ Thumbnail from the title slide; live chat on the console
- ⬜ Optional: own relay server (WebRTC → RTMP) for streaming without OBS
- ⬜ Multiple cameras; switch between them; picture-in-picture layouts
- ✅ Decided: OBS does cameras/mics/encoding, the app controls it (D-016)
- ⬜ IP/PTZ/NDI cameras, which need a desktop helper (Tauri/Electron) or OBS
- ✅ Verse overlays on the livestream output (D-017)

## Phase 4: Multi-device & accounts
- ✅ Single admin login (D-010) and hosting on Vercel
- ⬜ Per-user accounts and roles (pastor, media person, admin) via an auth provider
- ⬜ Cloud database + sync of the local data
- ⬜ Network transport (WebSocket / realtime) so a tablet or second laptop can control the screen. The protocol is already transport-agnostic (D-004)
- ⬜ Media-person console alongside the pastor console (both control the screen; the last action wins)
- ⬜ Stage/confidence display for the pastor (notes + timer + what's on screen)

## Phase 5: AI listening
- ⬜ Record sermons now to build a Telugu–English test set
- ⬜ Speech-to-text (Telugu + English code-mixed); detect spoken references and quotations
- ⬜ Suggest mode: highlight the matching verse or video; one tap to show
- ⬜ Auto mode once trusted. It calls the same controller actions as the buttons (D-005)

## Other modules (to be planned)
Choir & music team · Donations · Prayer requests · Community engagement · Events (cottage prayers, gatherings, house prayers, retreats) · Social media · Website (public sermon archive, podcast) · Live streaming
