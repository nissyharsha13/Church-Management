# Supabase migrations

These files are the **complete database structure** of the church's Supabase project (`church-management`). The first 11 are version 1.0.0. Run in order on an empty Supabase project, they rebuild every table, rule, function and storage bucket.

- **Church-wide modules** (created 12 Nov 2026): `core`, `people_groups`, `events_attendance`, `prayer_requests`, `donations`, `onboarding`.
- **Sermon app** (D-021 onwards): `sermon_module`, `church_youtube`, `member_profiles`, `google_profile_photo`, `open_invitation_links`.
- **Church website** (D-028, D-030): `website_roles`, `church_website`, `website_media_youtube`, `notice_banners` (D-031).
- Each file is the exact text applied to the database. The version prefix matches `supabase_migrations.schema_migrations`.
- **Checksums (md5)**, to verify a copy is identical:

| File | md5 |
|---|---|
| 20261112200008_core.sql | 673ce984f4070cdcc9eb5423dff4ee8b |
| 20261112200041_people_groups.sql | 51ca715993661361d62676a9aee7ef97 |
| 20261112200106_events_attendance.sql | 08484e57dff23ce7a11af95b6c60bb5d |
| 20261112200128_prayer_requests.sql | c8d092d34ecd6c07c527928ec001ba64 |
| 20261112200150_donations.sql | 9d49d566bb6c45e4c89beaf3b3bd7d9b |
| 20261112200215_onboarding.sql | 9504ef15f42f0d115eea2999ea9609b3 |
| 20261130191642_sermon_module.sql | 936259b8a4e63ded160e826601f05893 |
| 20261130204352_church_youtube.sql | bab499e634a219ee0fefa10b4bb18364 |
| 20261130211256_member_profiles.sql | 8eae5dc4cc332d8963e113610936cffe |
| 20261130213756_google_profile_photo.sql | da0d750c591bae5a8df759ad865576e1 |
| 20261201104337_open_invitation_links.sql | 9726b2239eb56da3421cbd8db78ce1c3 |
| 20261201194342_website_roles.sql | e8193b7e0d7d88439c67005e1d5ca4f3 |
| 20261201194427_church_website.sql | db71bb87796671decbbebc6693b7fd75 |
| 20261201215500_website_media_youtube.sql | 6623e4c508ca3bec051871a622672be2 |
| 20261201224615_notice_banners.sql | aa79ee56b351b2cd203e039ae2e7762e |

**New changes:** add a new file with the next version prefix, apply it with the Supabase tools, and keep the file exactly as applied. Explanations go in `docs/DECISIONS.md`, not as comments that differ from what was applied.

How to rebuild a database from these files: `docs/RESTORE-V1.md`, part D. To rebuild exactly version 1.0.0, run only the first 11.
