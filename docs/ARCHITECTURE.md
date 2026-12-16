# Architecture

## Overview

```
┌──────────────────────── one computer (today) ────────────────────────┐
│                                                                       │
│  Planner pages ──► IndexedDB (Dexie) ◄── Console (/present/[id])      │
│  /, /sermons/[id],    sermons, media,       │  useController()        │
│  /library, /settings  mediaFiles(Blob),     │  (source of truth)      │
│                       sessions, churches    ▼                         │
│                                       PresenterTransport              │
│                                       (BroadcastChannel)              │
│                                             │  state / media cmds     │
│                                             ▼  ▲ hello/ping/status    │
│                                       Display (/display)              │
│                                       <Stage> + <MediaPlayer>         │
│  public/bibles/<tr>/<BOOK>.json ──► loader (memory → Cache Storage → network)
└───────────────────────────────────────────────────────────────────────┘
```

## Folders

```
src/
  app/                    routes (thin). (site)/ = public church website at /; app/ = team app at /app (D-028): app/(main)/ pages with the header, app/sermons/ the full-screen sermon page
  lib/
    bible/                canon, reference parser, loader, slide builder, translations
    i18n/                 UI dictionary (en, te) + hooks
    session/              who is signed in, church, role, profile (initials, mobile helpers)
    supabase/             browser + server clients
    sync/                 IndexedDB ⇄ Supabase sync engine
    theme/                Light / Dark / System per device
    themes/               website + app colour themes, church calendar (festivals, Easter, Passover), Settings → Themes logic (D-034)
    db.ts                 IndexedDB schema (Dexie)
  components/             shared UI: AppHeader, UserMenu (name menu), Avatar, AccessGate, auth forms
  modules/
    sermons/              types, repo, editor components, autosave hook, workspace (Plan / Edit / Live)
    streaming/            YouTube + OBS, setup guides (HelpGuide)
    themes/               Settings → Themes section (D-034)
    team/                 Team page (invite, roles, website + prayer-team roles)
    website/              public church website: content model, cached data, pages, Website tab editor (D-028)
    prayer/               prayer requests (from the website form)
    notices/              notices module
    media/                media types, helpers, icons
    presenter/            protocol, transport, Stage, MediaPlayer, controller, camera
scripts/bibles/           fetch + build pipeline for Bible data
public/bibles/            generated Bible data (committed)
tests/e2e/                browser smoke test + fixtures
docs/                     you are here
```

Each future module (choir, events, donations…) gets its own `src/modules/<name>` folder and routes. Shared concepts such as the church, people and services live in `src/lib`.

## Presenter

**Protocol** (`modules/presenter/protocol.ts`): the console sends the complete `DisplayState` (scene, language mode, camera, font scale, church name) on every change. The display is stateless and only renders what it receives:

- **Scenes**: `blank`, `logo`, `title`, `camera`, `verse` (one slide's verses in both languages), `media`.
- **Media commands** (`play`, `pause`, `restart`) are separate messages tied to a `nonce`, so a stale command can never affect a different clip.
- **Display → console messages**: `hello` (on load; the console replies with the state), `ping` every 1.5 s (connection indicator), and `media-status` (progress and ended).

**Transport** (`transport.ts`): an interface with `send` and `subscribe`. Today it's a BroadcastChannel (same browser, same computer), plus **relays**: the console relays every message to the presentation OBS renders itself (`/obs-screen`, over obs-websocket custom events; see D-017). A WebSocket or cloud-realtime transport can be swapped in for multi-device control without changing the console or display (Phase 4).

**Controller** (`useController.ts`): all console actions are plain functions (`showVerse`, `gotoSlide`, `showMedia`, `blank`, `clear`…). Buttons, keyboard shortcuts and the future AI listener all call the same functions.

**Failsafes**
- The console persists its state in `localStorage` per sermon. Reloading the console resumes the same screen, slide, pointer and timer.
- The display keeps its last state in `sessionStorage`, re-sends `hello`, and resumes after a reload.
- `actionSeq`: an async verse load is discarded if any newer action happened while it was loading, so the newest action always wins.
- When a video ends, the screen returns to the background (camera, or logo).
- Blank, Logo and Clear are always one click or key away.

**Stage** (`Stage.tsx`) is shared by the display and the console's live monitor. All sizes use container-query units (`cqh`/`cqw`), so the monitor is an exact miniature of the projector. Text size is chosen from the text length (`fit()`) and adjusted by the console's font-scale control.

## Bible data

- Generated by `scripts/bibles/build.mjs` from public-domain or openly licensed sources (see BIBLES.md).
- Format: `public/bibles/<translation>/<BOOK>.json` → `{"c": [[verse1, verse2, …], …]}`. `""` means missing; `"^3"` means "printed together with verse 3" (combined ranges like IRV `3-4`).
- `book-meta.json` holds KJV verse counts for the pickers. `canon.json` holds book ids (USFM) and English and Telugu names and aliases for the parser.
- The loader checks memory, then Cache Storage, then the network. *Settings → Offline Bibles* pre-fills Cache Storage.
- Slides: a passage is split by a character budget (`slides.ts`), so long passages page instead of overflowing.

## Data storage

Local-first IndexedDB (see DATA-MODEL.md). Uploaded media is stored as Blobs, so it plays offline. Every record carries `churchId` so a cloud database can be added later for multiple churches (D-002).

## Sermon page (D-019)

`/sermons/[id]` is one page with three modes (`src/modules/sermons/workspace/`):
- **Plan** — `PlanSession`: `useController(…, { rehearsal: true })` with a null transport, so tapping only updates the preview on the right; no session record, nothing persisted.
- **Edit** — `EditMode.tsx` (content left, details + YouTube broadcast right), autosaved through `useSermonDraft` (which also picks up changes saved in other tabs when there are no local edits).
- **Live** — `LiveSession`: the real controller (BroadcastChannel + relays to OBS), OBS remote control and the YouTube stream flow.

Shared layout (`Session.tsx`): title bar (indicators, timer, stream button, End sermon) · `Toolbar.tsx` (screens as toggle tools; tapping the active tool pops back to what it replaced) · `Notes.tsx` (points with their verse/media tiles; "next" from `controller.nextUp`) · `Screens.tsx` (tabs: What YouTube sees, Presentation). `/present/[id]` redirects to `?mode=live`.

## Data and sign-in (D-021)

- **Local-first:** screens read and write IndexedDB (Dexie, `src/lib/db.ts`) as before.
- **Sync** (`src/lib/sync/engine.ts`): Dexie hooks → `outbox` → push to Supabase; pull since the last sync plus realtime → apply locally (without re-queuing). Media files go to Supabase Storage (`sermon-media`). Local records keep `churchId: "default"`; remote rows carry the real `church_id`.
- **Session** (`src/lib/session`): signed-in user → `user_roles` → church + module role + permissions (`useSession`, `useCan`). `AccessGate` wraps the app pages: it starts the sync, or shows "not on the team" / first-time church setup.
- **Server:** `proxy.ts` verifies the Supabase session cookie. The database (RLS) decides what each role may read or change.

## Church website (D-028)

```
visitor ──► /  /about /visit /give /prayer /sermons /live /notices      (src/app/(site), public, prerendered)
               │  getSite(): "use cache" + cacheTag("site") + cacheLife("minutes")
               ▼
            public_site(slug)  ── SECURITY DEFINER: published pages, sermons/notices marked onWebsite,
                                   church details, only the payment details shown on the Offering screen
team ──► /app/website (WebsiteEditor) ── site_pages.draft (RLS: website editors)
            Preview ──► /site-preview/… (signed in, uncached, drafts)
            Publish ──► publish_site_page() (publishers) ──► refreshSite() server action ──► updateTag("site")
visitor ──► Prayer form ──► sendPrayerRequest() server action ──► submit_prayer_request() ──► /app/prayer
website ──► getSiteVideos(site)  (modules/website/youtube.ts; "use cache" per channel: main 2 min / 1 h, Shorts as set)
               ──► YOUTUBE_API_KEY, else church_youtube (Supabase secret key) ──► Google token
               ──► YouTube Data API (channels forHandle, uploads playlist, videos)
```

- **English, with Telugu-first verses (D-029).** Page text is English; `Verse` (`modules/website/text.tsx`) shows a verse in Telugu with the English underneath. The site's fixed words live in `modules/website/labels.ts`, not the app dictionary (which follows a team member's app language). Look: navy/ivory/brass tokens (`--color-navy-*`, `--color-brass-*`, `ivory`, `parchment`, `ink`) and the `ui` class set in `modules/website/ui.tsx`.
- **Content model** (`modules/website/content.ts`): each page has fields (`te` is used only by verse fields) and starting text that uses `{church}`, `{pastor}`, `{times}`, `{address}`, filled in from Settings. A page that was never published shows its starting text.
- **YouTube (D-030, D-033):** the main channel (Website → Whole website, else the connected one) feeds Sermons, Live and the Home featured video; Shorts come from the connected channel, the main channel and extra channels. Settings and fixed slots are fields of the `site` page (`youtubeConfig`, `fillSlots`); the editor's pickers (`VideoPins.tsx`) read the same cached feeds through `loadPickerVideos()`. `youtubeFeed.ts` sorts the channel's videos into live / upcoming / recorded streams / Shorts / videos (pure, unit-tested); `videoViews.tsx` draws Sermons, Live and the Home sections, matching each broadcast to its sermon in the app.
- **Themes (D-034):** `lib/themes/calendar.ts` (pure date arithmetic, unit-tested) finds today's festival; `themes.ts` holds the themes (three base colours each) and picks the active one (`activeTheme(settings, "website" | "app", day)`). The website sets `data-site-theme` and `--tp/--ta/--tm` on its wrapper; the app sets `data-app-theme` and `--tapp` on `<html>` (`useAppTheme`, plus a boot script for the first paint). `globals.css` mixes the navy/brass/gold scales from those. Settings live in `sermon_settings.data.theme`; `public_site` returns them with `today` in the church's time zone.
- **Photos (D-030):** public bucket `site-media`, folder per church; the editor shrinks photos before upload.
- **Addresses:** the proxy only guards `/app`, `/present`, `/display`, `/site-preview` and `/api`. Later, `app.<domain>` is mapped onto `/app` in the proxy.
