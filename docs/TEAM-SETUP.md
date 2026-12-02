# Church team: sign-in, roles and invitations

The app keeps the church's sermons, media, notices and settings in the church's Supabase project, so every team member sees the same data on their own device (D-021). These are one-time steps for the person who manages the app.

## 0. Vercel: the one-time setup code (required, ~2 minutes)
Vercel → project **church-management** → **Settings → Environment Variables** → Add:
- **Key:** `SETUP_CODE` · **Value:** any phrase only you know · **Environment:** Production · mark it **Sensitive** → Save.
- Then **Deployments → ⋯ on the latest → Redeploy** so the app picks it up.

It is needed only once, to create the church (step 3). Without it, nobody can create a church.

## 1. Supabase: where sign-in may return to (required, ~2 minutes)
Supabase dashboard → project **church-management** → **Authentication → URL Configuration**:
- **Site URL:** `https://church-management-xi.vercel.app`
- **Redirect URLs** → Add: `https://church-management-xi.vercel.app/**` (and `http://localhost:3000/**` if you also run it locally)

Without this, confirmation and password-reset emails link to the wrong address.

## 2. Google sign-in (recommended, ~10 minutes)
1. **Google Cloud Console** (the same project as YouTube) → **APIs & Services → Credentials → Create credentials → OAuth client ID → Web application**, named "Divine Church sign-in".
   - **Authorized redirect URI:** `https://tzanywoxjelajsxhbycv.supabase.co/auth/v1/callback`
   - Copy the **Client ID** and **Client secret**.
2. Supabase → **Authentication → Sign In / Providers → Google** → Enable, paste the client ID and secret → Save.

Until Google is on, the "Continue with Google" button explains that it isn't switched on yet, and email + password works.

## 3. Become the first admin
1. Open the app → **First time? Create a password** with your email (or **Continue with Google** once step 2 is done). Confirm the email if asked.
2. You'll see "You're not on the church team yet" → **Set up the church** → enter the **setup code** (the phrase you saved as the `SETUP_CODE` environment variable in Vercel — step 0) and the church name → **Create the church**.
3. You're the church's **Admin**. Anything already planned in this browser (sermons, library, notices, branding, payment details) is uploaded to the church account automatically. The cloud icon in the header shows when it's saved.

## 4. Invite the team
Sign in at the website's **Sign in** button (or `/app`), then header → **Team** → **Invite someone**, then choose how:
- **Link / QR code** (easiest): type who it's for (e.g. "Brother Daniel") and pick a role → **Create link**.
  - Send it by **WhatsApp** or **Copy link**, or let them scan the **QR code** on your screen (you can also **Download QR**).
  - They open it and sign in with **Google or any email** (first time: create a password), and they're on the team.
  - The link works **once**, for **7 days**. A used link can't be used by anyone else. Cancel it any time under "Waiting to join".
- **By email**: type their email and pick a role → **Invite**. The link works only for that email address, for 14 days.
- Change a role or remove someone on the same page. The church always keeps at least one Admin.

| Role | Can |
|---|---|
| Admin | Everything: team, church settings, payment details, YouTube |
| Planner / Editor | Create and edit sermons, the media library and notices; invite operators and viewers |
| Operator (media team) | Run a live sermon: screens, OBS, YouTube |
| Viewer | Read sermons and notes |

**Extra roles, given on the Team page next to someone's role (Admin only):**

| Extra role | Can |
|---|---|
| Website: writes drafts | Edit the website's text and preview it (Website tab). Someone who publishes puts it live |
| Website: publishes | The above, and **Publish** |
| Prayer team | Read and answer prayer requests from the website (Prayer tab) |

Admins and Editors can always edit and publish the website. Admins and pastors always see prayer requests.

## 5. YouTube on the website: an API key (recommended, ~5 minutes)
The website shows the church's YouTube videos (Sermons, Live, Shorts). They are public, so no one has to sign in for this. With an API key, the website reads them on its own, whatever account is connected for live streaming (D-033).
1. Open Google Cloud Console (console.cloud.google.com) and choose the project used for Google sign-in.
2. **APIs & Services → Library** → search **YouTube Data API v3** → **Enable**.
3. **APIs & Services → Credentials** → **Create credentials → API key**. Then **Edit API key** → under **API restrictions** choose **Restrict key** → tick **YouTube Data API v3** → **Save**. (Leave "Application restrictions" as None: the website calls it from its server.)
4. In Vercel: the project → **Settings → Environment Variables** → add `YOUTUBE_API_KEY` with the key, for **Production** (and Preview if wanted) → **Save** → **Deployments → … → Redeploy** the latest one.

Without the key, the website borrows the connection from Settings → Live streaming, which also works, but stops if that account is disconnected.

## Good to know
- **Offline:** the app works without internet on a device that has opened it before. Changes wait on the device (cloud icon with a number) and sync when back online.
- **Per device:** theme and app language (name menu, top right) and the OBS connection are set on each computer.
- **Profile:** everyone fills in their own name, display name, photo and mobile (name menu → Profile). The team sees names and photos; only the Admin sees email addresses and mobile numbers.
- **Per church:** the YouTube channel. The Admin connects it once (Settings → Live streaming); everyone who runs a service then uses it, without the channel's password.
- **Invitation emails from the app itself** need a custom email server: Supabase → Authentication → **Emails → SMTP Settings**. Until then, use WhatsApp, Email it or Copy link.
