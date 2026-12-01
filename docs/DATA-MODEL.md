# Data model

Stored locally in IndexedDB (database `church-management`, schema in `src/lib/db.ts`). Every table carries `churchId` (currently always `"default"`) so the same records can sync to a multi-church cloud database later.

## Current (v1)

| Table | Key fields | Notes |
|---|---|---|
| `churches` | id, name, tagline, uiLanguage, defaultPrimaryTranslation, defaultSecondaryTranslation, defaultSpeaker | Church settings |
| `sermons` | id, churchId, title, date, serviceName, speaker, gist, status, points[], verses[], media[], primaryTranslation, secondaryTranslation | See below |
| `media` | id, churchId, title, kind (video/image), source (file/youtube), fileId, youtubeId, startSec, endSec, tags | Media library |
| `mediaFiles` | id, blob | File contents, kept separate so listing the library stays fast |
| `sessions` | id, sermonId, startedAt, endedAt, events[] | What was shown and when |

### Sermon (embedded)

```ts
points: { id, title, notes, minutes? }[]                 // ordered outline ("cue list")
verses: { id, pointId | null, ref: { book, chapter, start, end } }[]
media:  { id, pointId | null, mediaId }[]
status: "draft" | "ready" | "delivered"                  // set to delivered by "End sermon"
```

- `book` is a USFM id (`JHN`). References are stored as structured data, never as text, so later we can search by book and see which parts of the Bible have been preached.
- A cross-chapter passage is stored as two references.
- Removing a pointer moves its verses and media to "general"; they are not deleted.

## Planned

| Entity | Purpose | Module |
|---|---|---|
| **Service** | A gathering: date, time, type (Sunday, cottage prayer, house prayer, retreat…), venue, language. Sermon, worship set, livestream and volunteers attach to it. Today `sermon.date` + `serviceName` stand in for it (D-003) | Events |
| Series | Ordered group of sermons | Sermons |
| Person / Speaker | Speakers, choir members, volunteers, members | People |
| User / Role | Pastor, media person, admin; per church | Accounts |
| WorshipSet / Song | Songs + lyrics for a service, shown through the same display | Choir |
| Church (tenant) | Several churches on one cloud deployment | Platform |
- `church_youtube` (Supabase, D-022): one row per church — `sealed` (encrypted Google refresh token), `channel` (id, title, thumbnail, url), `stream_id` (permanent stream key), `connected_by`. Readable by roles that run live; written by the Admin.
- `people` (church-wide table, D-023): a member's profile — `first_name`, `last_name`, `preferred_name` (display name), `phone` (not yet verified), `photo_path` (private `avatars` bucket), `email` (mirrors their sign-in email). Written by the member via `save_my_profile`; read by the team via `team_profiles` (email and mobile for the Admin only).
- `site_pages` (Supabase, D-028): one row per church and website page (`home`, `about`, `visit`, `give`, `prayer`, `site`) — `draft` and `published` (`{ field: { en, te } }`), `published_at/by`. Website editors write `draft` only (column grants); `publish_site_page()` copies the draft to `published` for publishers and records it in `site_revisions` (history).
- Sermons and notices gain `onWebsite` (inside their `data`): listed on the website when true.
- `prayer_requests` (church-wide table): the website form adds requests through `submit_prayer_request()` with `visibility = prayer_team`; Admin, Pastor and the prayer team read and update them in the app (`/app/prayer`).
- Roles: `app_role` gains `website_editor` and `website_publisher` (D-028); `prayer_team` is now assignable on the Team page.
- Storage bucket `site-media` (public, D-030): website photos at `<church id>/<page>-<field>-<random>.jpg`; written only by that church's website editors. Page fields hold the photo's public address.
- `public_site()` also returns `church.youtube` (the connected channel's id, title and address) and `streamed` (sermons streamed publicly on YouTube, with their broadcast id) (D-030).
- Notices gain `image` (banner address), `link` and `linkLabel` (the website's button) (D-031). The Website tab's Visit page holds the venue: `mapsUrl`, `placeName`, `address`, `lat`, `lng`.
