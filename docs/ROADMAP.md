# Roadmap

The single place to see what's built, what's next and in which order. Decisions behind each item are in `docs/DECISIONS.md` (D-numbers).

Legend: ✅ done · 🟡 partly done · ⬜ not started · ⏸ parked (decided to do later)

**Saved versions:** v1.0.0 (1 Dec 2026), the code on branch `release/v1.0.0`. How to go back: `docs/RESTORE-V1.md`.

---

## At a glance

| # | Next up (in this order) | Status | Depends on | Size |
|---|---|---|---|---|
| 1 | [Mobile UI: full fix and optimisation](#1-mobile-ui-full-fix-and-optimisation) | ✅ (D-025) | — | M |
| 2 | [Choir module: songs, lyrics on screen, karaoke view](#2-choir-module) | ⏸ parked: material plan ready ([CHOIR-SOURCES](CHOIR-SOURCES.md)) | (1) for the phone console | L |
| 3 | [Church website + CMS + community login](#3-church-website--cms--community-login) | 🟡 phase 1 done (D-028); phase 2 next | 5a (per-church set-up) recommended first | XL |
| 4 | [Seasonal themes (Christmas, New Year, Good Friday, Easter…)](#4-seasonal-themes) | ⬜ | (3) for the website part | M |
| 5 | [A product for any church (multi-church, easy set-up, pricing)](#5-a-product-for-any-church) | ⬜ | — | XL |
| 6 | [Online donations (India, then worldwide)](#6-online-donations-payment-gateway) | ⬜ | (3) give page; church registrations (80G, FCRA) | L |
| 7 | [Accounting and compliance, mostly automatic](#7-accounting-and-compliance) | ⬜ | (6) | L |
| 8 | [Funds management and transparency](#8-funds-management-and-transparency) | ⬜ | (7) | M |

Size: S = days · M = 1–2 weeks · L = 3–5 weeks · XL = 6+ weeks, including tests and docs. Rough guides only.

> **Recommended order tweak:** do the *foundations* of #5 (5a below: remove the "Divine Church" hard-coding, add a per-church settings record, put the church in the web address) **before #3**. The website and CMS are per church; building them on a single-church set-up would mean redoing them. The rest of #5 (pricing, onboarding, billing) stays where it is.

**Parked (⏸), to come back to:** Email through Brevo · Mobile number OTP by SMS · Streaming to several platforms at once · Native-speaker review of the Telugu text. Details under [Parked](#parked).

---

## 1. Mobile UI: full fix and optimisation

**Goal:** the pastor can plan and run a whole service from a phone, and every page works well on phones and tablets.

**Scope**
- **Sermon page (Plan / Edit / Live) on a phone:**
  - **Portrait first** (the phone is held upright); landscape works too, for a phone resting on the pulpit.
  - A bottom dock with ◀ / **NEXT** ▶ and what's on screen now.
  - A scrollable row of tools (Prayer, Offering, Notices, Title, Camera, Logo, Blank…).
  - Screens, OBS and YouTube in bottom sheets.
  - **End sermon** on screen when there's room, otherwise in the ⋮ menu.
- **Tablet:** two columns (notes and screens), with the toolbar along the top.
- **Every other page** works on phones:
  - header navigation as a bottom bar or menu;
  - Sermons list, Library, Notices, Team, Settings, Profile;
  - login and invite pages;
  - dialogs: verse picker, help guides, name menu.
- **Comfort and safety:**
  - touch targets at least 44 px, no sideways scrolling, safe areas around the notch;
  - the screen stays awake during a live service;
  - large, clear buttons for dim church lighting.
- **Tests:** phone and tablet sizes, portrait and landscape, with screenshots, in the automated tests.

**Done (D-025).**
- The screens preview: a small live thumbnail is always in the bottom bar, and the full Screens · OBS · YouTube panel opens on tap.
- **Next for this item:** try it on the pastor's own phone during a rehearsal and adjust: text sizes, what the bottom bar shows, and whether the tools row needs reordering.

---

## 2. Choir module

**Goal:** the media person shows song lyrics on the hall screen and the stream, in the view that fits the moment, so the choir and the congregation can sing along in worship (ఆరాధన).

**Scope**
- **Song library:**
  - **Fields:**
    - title in Telugu and English, and lyrics by section (verse / chorus / bridge);
    - language, and a **transliteration** (Telugu in English letters, for those who can't read Telugu script);
    - writer and composer, key, tempo;
    - tags (worship, praise, Christmas…);
    - **source and licence**.
  - **Search** by title, first line or any line, in Telugu and English.
  - **Import** from open formats: OpenLyrics (used by OpenLP), OpenSong, ChordPro and plain text.
  - **Sources, growing over time:**
    - public-domain hymns, e.g. older hymns from Andhra Kraisthava Keerthanalu and classic English hymns;
    - the church's own song sheets;
    - open collections whose licence allows reuse.
- **On screen (presentation and stream):**
  - **Views:** full song; stanza by stanza; **line by line in time with the music** (karaoke style: the line being sung is highlighted and the next line shows smaller).
  - **Karaoke timing:** a "tap to time" tool. During practice the media person taps at each line, and the timing is saved with the song. Timed lyric files (LRC) can be imported where they exist.
  - **Media person's controls:** next / previous section, jump to the chorus, blank, font size, background (plain, theme or camera).
- **In the order of service:** add songs to the service plan. The console shows them like verses: tap to show, NEXT to move on.
- **Between songs:** "Join us in worship" (ఆరాధనలో పాల్గొనండి) screens, the choir's name and the song credits, as toolbar tools.
- **Choir team:** members and roles (leader, singers, musicians); each Sunday's song list shared with the team; practice notes. Later: chords for the musicians and practice attendance.

**Important: lyrics and copyright.**
- Many Telugu and English worship songs are copyrighted. Showing or streaming them can need a licence; for English songs, CCLI's church and streaming licences, where available.
- Copying lyrics from websites usually breaks their terms of use.
- So the app records each song's **source and licence**, prefers public-domain and permitted sources, lets the church enter its own lyrics, and shows the credits on screen.

**Songbooks to start with (decided):** Andhra Kraisthava Keerthanalu, the church's own song sheets, and songs from public sources added over time.

**Material plan:** [CHOIR-SOURCES.md](CHOIR-SOURCES.md): sources and their legal status, the order to collect songs in, the song-sheet template the importer will read, and the open questions for the church.

---

## 3. Church website + CMS + community login

**Goal:** a public church website, managed by the church team from this app. The app becomes the back office for both the website and the church, and community members can sign in with Google.

**Scope**
- **Public website** (fast, findable on Google, on the church's own domain):
  - Home, About, Service times, Sermons archive (from the sermon module and YouTube), Live (while streaming).
  - Events, Notices, Give, Prayer request form, Contact and map, Gallery.
  - English and Telugu.
- **Content management in the app:**
  - pages and sections (text, images, buttons), announcements and blog, events, gallery, menus;
  - **draft → preview → publish**, so nothing half-done goes live, with edit history;
  - one media library shared with the sermon module.
- **Two ways to sign in:**
  - **Community (members and visitors):** "Sign in with Google" on the website, to see member-only content (e.g. directory, prayer wall, their giving history) and their profile.
  - **Church team:** a separate **"Church team" tab** on the sign-in page, leading into the app: website content, sermons, streaming, team.
  - The database already separates these: the team roles exist, and community members get only the "member" role.
- **Website roles:** Website editor (writes content) and Publisher (puts it live), alongside the existing roles.

**Decided (D-028)**
- Website at the main address; the team app under `/app` now, on `app.<church-domain>` once a domain is bought.
- Domain: the current `vercel.app` address for now.
- Content: no existing site; drafts in English and Telugu are written for the team to edit.
- **Phase 1:** public pages + the Website editor (draft → preview → publish, history) + Website editor/publisher roles.
- **Phase 2:** community Google sign-in, members-only pages, gallery, blog.

**Phase 1 done (D-028, D-029):** public pages in English with Telugu-first Bible verses, navy & gold design (Home, About, Visit, Sermons, Live, Notices, Give, Prayer), the Website tab (draft → preview → publish, history), Website editor / publisher roles, sermons and notices "on the website", the prayer form and the Prayer requests screen with a Prayer team role.
- **Next for this item:**
  - the church reviews and publishes each page;
  - ~~photos on the website~~ (done, D-030);
  - ~~YouTube sermons, Shorts and the live stream on the website~~ (done, D-030);
  - Facebook / Instagram feeds on the website (YouTube is in; these need their own connections);
  - ~~venue from a Google Maps link, notices with banners~~ (done, D-031); ~~side-by-side notices, venue from the embed code~~ (done, D-032); ~~website YouTube on its own key, several Shorts channels, fixed slots, Shorts settings~~ (done, D-033); ~~themes for the website and the app, festivals on the church calendar~~ (done, D-034);
  - a custom domain, then the app on `app.<domain>`;
  - phase 2 above.

---

## 4. Seasonal themes

**Goal:** the website, the presentation screen and the stream look right for the season. Themes switch automatically by date, and can be changed by hand.

**Scope**
- **What a theme changes:**
  - **Presentation and stream:** welcome and thank-you board backgrounds, colours, decorations (snow, stars, lilies, the cross), the greeting, the verses that rotate on the welcome board, and the style of the verse band and title card.
  - **Website:** banner picture, colours, a seasonal message on the home page.
  - **App:** a gentle accent only, so it stays calm to work in.
- **Calendar (set up once, then automatic):**
  - **Advent and Christmas** (1 Dec – 6 Jan, on a gentle Winter base).
  - **New Year** (31 Dec – 1 Jan, with a watch-night service screen).
  - **Lent** and **Palm Sunday**.
  - **Good Friday:** **sombre, no celebration** — deep purple or black, the cross, no festive movement.
  - **Easter:** the date is worked out each year; white and gold; "He is risen" / "ఆయన లేచియున్నాడు".
  - **Pentecost**, the **church anniversary**, Mother's Day, Harvest Festival, and Sankranti if wanted.
- **In the app:** preview each theme on every surface before it goes live. New themes can be added as content, without changing code.

---

## 5. A product for any church

**Goal:** any church can start using the app after a few minutes of set-up. It can be offered to other churches as a clear package with a price, runs cheaply when small, and grows safely.

**5a. Foundations** (recommended before #3)
- **No more hard-coding:**
  - Today the church name, emblem, wordmark and "Divine Church" in guides and emails are built in, and the app assumes Telugu.
  - Replace these with a per-church profile: languages, logo, colours, pastor, address, payment details.
- **The church in the web address:** `<church>.<product-domain>` or `<product-domain>/<church>`, and later the church's own domain.
- **Self-service start:**
  - a church signs up and the product owner approves it (this replaces the one-time setup code);
  - a set-up wizard: profile, logo, team invites, YouTube, OBS;
  - sample content to explore.
- **Churches kept apart:** this is already in place — every record carries the church's id, and database rules keep churches apart. Add automatic tests proving one church can never see another's data.

**5b. Architecture for scale**

| Stage | Set-up | Fits | Rough monthly running cost* |
|---|---|---|---|
| Start | One app and one database for all churches (shared, each church's data kept apart) | 1–50 churches | Vercel Pro ~$20 + Supabase Pro ~$25 + storage and bandwidth |
| Growing | The same, plus video on a streaming service, background jobs and monitoring | 50–500 churches | grows mainly with video and traffic |
| Large or special | A separate database for a large church or diocese that needs its own (same code) | on request | per church |

\* Check current prices before quoting. Video storage and bandwidth are the costs that grow most.

**5c. What to offer churches (to finalise)**
- **Subscription** in tiers:
  - by features: Sermons + Screens · + Streaming · + Website · + Donations and Accounts;
  - and by team size or storage.
- **One-time set-up service:** onboarding, bringing in data (songs, members), training, YouTube and OBS set-up.
- **Optional equipment kit:** a laptop for OBS, camera, capture card and audio interface, with recommended models.
- **Support plans.**
- **Billing** for subscriptions in the app (through the payment gateway in #6).

**To decide:** prices; who provides support; a product name separate from "Divine Church".

---

## 6. Online donations (payment gateway)

**Goal:** members and well-wishers give online by UPI, card or netbanking — from anywhere in India first, then from abroad — and every gift gets a receipt automatically.

**Scope**
- **Gateway:** an Indian payment gateway that accepts churches registered as trusts or societies, e.g. Razorpay, Cashfree or PayU.
  - UPI costs little or nothing; cards cost about 2%.
  - **Monthly giving** (UPI AutoPay or e-mandate) for tithes.
- **Give page,** on the website and in the app:
  - choose a purpose: tithe, offering, building fund, missions, special appeal;
  - amount, once or monthly;
  - PAN, where it's needed for an 80G receipt.
- **Receipts:** instant by email or WhatsApp, as an 80G receipt if the church has 80G approval. Signed-in members see their own giving history.
- **The Offering screen in the service:** a live gateway QR, next to the existing UPI QR.
- **From abroad:**
  - Gifts from foreign sources need the church to have **FCRA registration**, and can only be received into the FCRA account at SBI, New Delhi Main Branch.
  - **Indian citizens living abroad generally don't count as a foreign source**; OCI cardholders and foreign nationals do.
  - The app keeps foreign gifts **separate**, and doesn't accept them if the church has no FCRA registration.

**Before building, confirm with the church's chartered accountant:**
- whether the church is a trust or a society;
- 12A/12AB registration, 80G approval and PAN;
- FCRA status.

---

## 7. Accounting and compliance

**Goal:** the books keep themselves as far as possible. Each gift and expense is recorded once, and reports and filings are ready with little effort.

**Scope**
- **The books:**
  - money in (online gifts from #6, cash, cheques) and money out (expenses, with the bill attached);
  - bank accounts, with bank-statement import and matching;
  - a list of accounts suited to a church trust or society.
- **Made automatically from the records:**
  - **Form 10BD**, the yearly statement of 80G donations (due 31 May), and the **Form 10BE** certificates for donors;
  - the income and expenditure account, receipts and payments account, and balance sheet;
  - statements for each fund (see #8).
- **Rules the app checks or warns about** (to confirm with the CA):
  - cash gifts over ₹2,000 can't get 80G;
  - limits on anonymous donations;
  - FCRA money kept separate, with its yearly **FC-4** return;
  - reminders for the audit (Form 10B / 10BB), ITR-7, and 12AB / 80G renewals.
- **For the accountant:** export to Tally or Excel, read-only access for the auditor, and a month-end checklist.

---

## 8. Funds management and transparency

**Goal:** money given for a purpose is used for that purpose, and the church can show it clearly to members and to the authorities.

**Scope**
- **Funds:**
  - general and designated funds (e.g. Building Fund, Missions, Benevolence), with FCRA money always kept separate;
  - opening balances;
  - transfers between funds, with approval.
- **Spending:**
  - budgets per fund and ministry;
  - expense requests approved by **two people** (one enters, another approves), with the bill attached;
  - a record of payments.
- **Reports:**
  - how each fund and project was used;
  - **a transparency page for members** with totals and progress (e.g. "Building Fund: ₹X raised, ₹Y spent") and no personal donor details;
  - reports for the board or committee.
- **Audit trail:** who entered, approved or changed what — kept permanently.

---

## Parked

| Item | Where it stands | What it needs |
|---|---|---|
| ⏸ **Email through Brevo** | Step-by-step guide ready: `docs/EMAIL-SETUP.md` | A domain to send from; DNS records; the SMTP key entered in Supabase; church-branded email templates (with the 6-digit code for email changes); then "Send invitation by email" from the Team page |
| ⏸ **Mobile number OTP** | Mobile numbers saved on profiles, marked "not verified yet" | An SMS provider: Twilio Verify (uses its own approved message templates) or Brevo SMS / MSG91 (need DLT registration in India); then phone verification through Supabase |
| ⏸ **Streaming to several platforms** (Facebook, Instagram…) | YouTube done | A choice between a relay service (e.g. Restream; simple, monthly fee) and an OBS multiple-outputs plugin (free, needs more upload speed). Facebook can be controlled from the app like YouTube; Instagram has no way for apps to go live, so it needs a stream key from its Live Producer |
| ⏸ **Telugu review** | Every screen has a first Telugu draft | A native speaker to review the app text (`src/lib/i18n/dictionary.ts`), the guides and the short Bible book names |

## Later and ideas

- **Sermons:** series and templates; search and filter (by book, speaker, series); plan prayer moments for each point.
- **Screens:**
  - the app opening with no internet;
  - the screen window placing itself on the projector;
  - library videos and pictures on the stream (today a title card shows instead);
  - a stage display for the pastor (notes, timer, what's on screen);
  - a media-person console on a second device.
- **Streaming:**
  - switch OBS scenes automatically from the console;
  - a thumbnail from the title slide;
  - live chat in the console;
  - several cameras and picture-in-picture;
  - network (IP/PTZ/NDI) cameras, which need a desktop helper or OBS.
- **Team:** a record of who changed what in sermons and settings.
- **AI listening:**
  - record sermons to build a Telugu–English test set;
  - speech-to-text for mixed Telugu and English;
  - suggest the verse being read (one tap to show);
  - an automatic mode once it's trusted.
- **More modules:** prayer requests; events (cottage prayers, house prayers, retreats); community engagement; social media; podcast.

---

## Done

**Foundation**
- The app, its module folders, documentation and decision log; hosted on Vercel.
- Bible data: 8 translations in Telugu and English, available offline.
- Verse references understood in Telugu and English book names.
- The app in English and Telugu.

**Sermon planner**
- Topic, date, service, speaker, status, gist.
- Points with notes and minutes.
- Verses typed or picked (D-012), shown in both languages.
- Media library: videos, pictures, YouTube with start and end times.
- Telugu transliteration (D-011); autosave; duplicate.
- **Five different sample sermons for demos and testing:** each click adds the next one, never a repeat; the button is disabled once all five are there (D-024).

**Phones and tablets (D-025)**
- **Sermon page on a phone:** a one-line header and status strip, a tools row that scrolls sideways, the notes, and a bottom bar (◀ · on screen now · NEXT ▶). Screens, OBS and YouTube open in a panel from the bottom. Works in portrait and landscape.
- **End sermon:** on the screen when there's room, otherwise in ⋮.
- **Screen stays awake** during a live service.
- **Tablets:** notes and screens side by side.
- **Other pages:** a bottom tab bar on phones; no page wider than the screen; bigger touch targets.

**Live service**
- One sermon page with Plan, Edit and Live (D-019):
  - notes with verse and media tiles;
  - a toolbar of on/off tools;
  - status lights;
  - a timer that starts at the first sermon screen.
- Screens:
  - a display window with verses sized to fit (both languages or one), title, logo, blank;
  - videos, pictures and YouTube;
  - camera (USB or HDMI capture);
  - keyboard and clicker control;
  - recovery after a reload.
- Boards:
  - welcome and thank-you boards with clock, rotating verses and the YouTube QR (D-014);
  - prayer screen (D-015);
  - Offering screen with the UPI QR or bank details;
  - Notices screen;
  - church branding (D-013).
- Display: Telugu text never cut off (D-018); dark mode (D-020).

**Streaming**
- YouTube from the app (D-016):
  - a broadcast per sermon;
  - a permanent stream key;
  - go live / end;
  - viewer count;
  - automatic chapters.
- OBS controlled from the app: stream key, start / stop, scenes, mics with level meters.
- The presentation drawn inside OBS as a clean 1080p picture, with verses as a band over the camera (D-017).
- One stream button: Start OBS → Go live → End live. The live ends by itself 5 minutes after the sermon ends.

**Church team**
- Sign-in with Google or email and password.
- Invite-only access.
- Four roles, enforced by the database (D-021).
- Team page: invite by link, change roles, remove people.
- Invite with a single-use link or QR code for a named person, accepted with any email or Google account (D-026).
- Church data shared between devices, working offline and updating live.
- YouTube connected once for the whole church (D-022).
- "How to connect" guides for YouTube and OBS, written for each role (D-022).
- Name menu (Profile · Theme · Language · Sign out).
- Profile page (D-023):
  - name and display name;
  - photo (Google picture or initials by default);
  - email change with a code;
  - mobile number;
  - password.
