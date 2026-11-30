# Email through Brevo

Supabase sends the app's sign-in emails: confirm your email, reset password, change email (6-digit code). Its built-in sender is only for trying things out. It sends just a few emails an hour, and they often land in spam. With **Brevo** as the sender ("custom SMTP"), these emails come from the church's own address and arrive reliably.

```
App (sign-up, forgot password, change email)
   └─► Supabase Auth ──SMTP──► Brevo ──► member's inbox
                                 ▲
             church domain proves Brevo may send for it (DNS records)
```

**What you need:** the Brevo account (done), access to the church domain's DNS settings, and about 30 minutes. DNS changes can take from a few minutes up to 48 hours to apply.

> **Keys stay out of chat and out of the code.** The Brevo SMTP key goes only into the Supabase dashboard (step 5). If an API key is needed later, it goes into Vercel as a *Sensitive* environment variable.

---

## 1. Decide the sender address

- **Use the church's own domain**, e.g. `no-reply@divinechurch.in`, with the name **Divine Church**.
- **Avoid Gmail addresses.** Gmail and Yahoo publish rules (DMARC) that make mail "from @gmail.com" sent by any other service fail or go to spam. Brevo also warns against free-mail senders.
- **No domain yet?** A `.in` or `.org` domain costs about ₹500–1,000 a year, for example from GoDaddy, Hostinger, Namecheap or Vercel Domains. If it's bought on, or pointed to, Vercel, Claude can add the DNS records in step 3 for you.
- **Replies:** emails from `no-reply@…` can carry a *reply-to*, such as the church office's address, so answers reach a person. If someone reads that mailbox, you can use a real address (`office@…`) as the sender instead.

## 2. Brevo: finish account activation

1. Sign in at **app.brevo.com**. Complete **My profile / Company**: church name, address and website if there is one.
2. Open **Transactional** (or **SMTP & API**). If Brevo shows *"Your SMTP account is not yet activated"*, use the button there to request activation. It usually takes a few hours, and Brevo may ask what you send (answer: account emails for church team members, roughly 10–50 a month).
3. The **free plan** allows **300 emails a day**, which is plenty for a church team.

## 3. Brevo: authenticate the domain (DNS)

1. Go to **Settings (gear) → Senders, Domains & Dedicated IPs → Domains → Add a domain**. Enter `divinechurch.in` (your domain).
2. Choose **"Authenticate the domain yourself"**. (If Brevo offers automatic setup for your DNS host, such as GoDaddy or Cloudflare, you can use that instead.)
3. Brevo lists 3–4 records. At your DNS host (e.g. GoDaddy → My Products → Domain → **DNS → Add record**), add each one **exactly as shown**:

   | Type | Name / Host | Value (from Brevo) | Why |
   |---|---|---|---|
   | TXT | `@` | `brevo-code:xxxxxxxx…` | proves you own the domain |
   | CNAME (or TXT) | `brevo1._domainkey` | `b1.divinechurch-in.dkim.brevo.com` | **DKIM**: signs each email |
   | CNAME (or TXT) | `brevo2._domainkey` | `b2.divinechurch-in.dkim.brevo.com` | DKIM (second key) |
   | TXT | `_dmarc` | `v=DMARC1; p=none; rua=mailto:rua@dmarc.brevo.com` | **DMARC**: tells inboxes what to do with fakes |

   - Copy the values from **your** Brevo screen; the ones above are only examples of their shape.
   - At most DNS hosts, **Name** is just the part before your domain (`brevo1._domainkey`, not `brevo1._domainkey.divinechurch.in`).
   - **SPF:** if Brevo also lists an SPF record and the domain already has one (`v=spf1 …`), don't add a second one. Merge them into one record, e.g. `v=spf1 include:_spf.google.com include:spf.brevo.com ~all`.
   - If a `_dmarc` record already exists, keep the existing one.
4. Back in Brevo, click **Authenticate this email domain**. Every line should turn green. If one stays red, wait an hour and check again.

## 4. Brevo: add the sender and create the SMTP key

1. Go to **Settings → Senders, Domains & Dedicated IPs → Senders → Add a sender**:
   - Name `Divine Church`, email `no-reply@divinechurch.in`.
   - Brevo emails a confirmation to that address, which isn't needed when the domain is already authenticated.
2. Go to **Settings → SMTP & API → SMTP tab** and write down:
   - **SMTP server:** `smtp-relay.brevo.com`
   - **Port:** `587`
   - **Login:** something like `8a1b2c001@smtp-brevo.com`. This is **not** your own email address.
3. Click **Generate a new SMTP key**, name it `Supabase`, and copy the key. **Brevo shows it only once**, so paste it straight into step 5. If it's lost, delete it and generate a new one.

## 5. Supabase: use Brevo for sending

Supabase dashboard → project **church-management** → **Authentication → Emails → SMTP Settings** → turn on **Enable custom SMTP**:

| Field | Value |
|---|---|
| Sender email address | `no-reply@divinechurch.in` (the sender from step 4) |
| Sender name | `Divine Church` |
| Host | `smtp-relay.brevo.com` |
| Port number | `587` |
| Minimum interval per user | `60` seconds (default) |
| Username | the **Login** from step 4.2 (`…@smtp-brevo.com`) |
| Password | the **SMTP key** from step 4.3 |

Then click **Save changes**.

Then go to **Authentication → Rate Limits → "Rate limit for sending emails"** and set it to e.g. **100 per hour**. The built-in sender was capped at a few per hour; with Brevo you choose the limit.

## 6. Supabase: the email templates

Supabase dashboard → **Authentication → Emails → Templates**. Each template has a **Subject** and a **Body (HTML)**. Claude prepares church-branded versions (English and Telugu, gold and white) in `docs/email-templates/` for you to paste in:

| Template | Sent when | Must contain |
|---|---|---|
| Confirm signup | someone creates a password account | `{{ .ConfirmationURL }}` |
| Reset password | "Forgot password?" | `{{ .ConfirmationURL }}` |
| Change email address | Profile → Change email | **`{{ .Token }}`** (the 6-digit code the profile page asks for) |
| Magic link / Invite / Reauthentication | not used by the app today | leave as they are |

## 7. Test it

1. In a private browser window, open the app → **First time? Create a password** with a personal email address that isn't on the team yet. The confirmation email should arrive within a minute, from *Divine Church*.
2. Try **Forgot password?** for that address too.
3. In Brevo → **Transactional → Logs (Real-time)**, each email shows as *Delivered*. If one says *Blocked* or *Soft bounce*, the log says why.
4. Optional: send any email from `no-reply@…` to the address shown on **mail-tester.com** and check the score (aim for 9/10 or more).
5. Afterwards, the test account can be deleted in Supabase → Authentication → Users.

## 8. Afterwards (app work)

- **Email invitations from the Team page:** the app sends the invitation itself, through Brevo's API from the server, in the church template. This needs a Brevo **API key** (Brevo → SMTP & API → API keys) stored in Vercel as `BREVO_API_KEY` (*Sensitive*). Copy, WhatsApp and the email-app link keep working.
- **Mobile OTP** stays on the roadmap. It needs an SMS provider; in India that means DLT registration, or a provider with pre-registered templates.

### If something goes wrong

| Problem | Fix |
|---|---|
| Supabase: "Error sending confirmation email" | Check the Username (the `…@smtp-brevo.com` login, not your email) and the SMTP key; make sure the Brevo SMTP account is activated (step 2) |
| Emails go to spam | The domain isn't fully authenticated (step 3: all green?), or the sender isn't on that domain |
| Brevo: "sender not valid" | The sender email in Supabase must exactly match the sender (or domain) added in Brevo |
| Nothing arrives, Brevo log is empty | Supabase didn't send: check its rate limit (step 5) and **Authentication → Logs** |
