// End-to-end test of the church team (D-021): invite-only access, roles, live sync between people.
// Uses the isolated "E2E Test Church" + its test accounts in Supabase.
// Usage: npm run build && NODE_USE_ENV_PROXY=1 npm start -- -p 3100
//        E2E_PASSWORD='<e2e accounts password>' NODE_USE_ENV_PROXY=1 npm run test:e2e:team [screenshot-dir]
const { chromium } = require("playwright");
const path = require("node:path");
const fs = require("node:fs");
const { browserProxy, client, resetTestChurch, signIn } = require("./supa.cjs");

const BASE = process.env.BASE_URL || "http://localhost:3100";
const OUT = process.argv[2] || path.join(__dirname, "screenshots");
fs.mkdirSync(OUT, { recursive: true });
const ok = (cond, msg) => { console.log(`${cond ? "PASS" : "FAIL"}  ${msg}`); if (!cond) process.exitCode = 1; };
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const GOOGLE_PNG = Buffer.from("iVBORw0KGgoAAAANSUhEUgAAAAgAAAAICAIAAABLbSncAAAAEUlEQVR4nGNwav2CFTEMLQkAGc1uwRO7N3AAAAAASUVORK5CYII=", "base64");

(async () => {
  if (!process.env.E2E_PASSWORD) throw new Error("Set E2E_PASSWORD");
  const { c: adminApi, churchId } = await resetTestChurch();
  // The invitee starts outside the team.
  const invitee = await client("invitee");
  const { data: me } = await invitee.auth.getUser();
  await adminApi.from("user_roles").delete().eq("church_id", churchId).eq("user_id", me.user.id);
  await adminApi.from("people").delete().eq("church_id", churchId).eq("user_id", me.user.id); // fresh profile each run
  const { data: out } = await (await client("outsider")).auth.getUser();
  await adminApi.from("user_roles").delete().eq("church_id", churchId).eq("user_id", out.user.id);
  await adminApi.from("people").delete().eq("church_id", churchId).eq("user_id", out.user.id);

  const browser = await chromium.launch({ ...browserProxy() });
  const errors = [];
  const person = async () => {
    const ctx = await browser.newContext({ viewport: { width: 1280, height: 860 } });
    // The Editor test account has a Google identity whose picture is this address (fixture); serve it locally.
    await ctx.route("https://lh3.googleusercontent.com/**", (r) => r.fulfill({ contentType: "image/png", body: GOOGLE_PNG }));
    const page = await ctx.newPage();
    page.on("pageerror", (e) => errors.push(e.message));
    return page;
  };
  try {
    // 1. Someone not on the team signs in: no access, and can't create a church without the code.
    const outsider = await person();
    await signIn(outsider, BASE, "outsider");
    await outsider.getByTestId("no-access").waitFor({ timeout: 15000 });
    ok(true, "a signed-in person who isn't on the team sees 'not on the church team yet'");
    await outsider.getByTestId("setup-open").click();
    await outsider.getByLabel("Setup code").fill("wrong-code");
    await outsider.getByTestId("setup-create").click();
    await outsider.getByTestId("setup-error").waitFor();
    const setupMsg = await outsider.getByTestId("setup-error").innerText();
    ok(/setup code/i.test(setupMsg), `creating a church needs the one-time setup code (${setupMsg})`);
    await outsider.screenshot({ path: `${OUT}/t1-no-access.png` });

    // 2. Admin: sample sermon (synced to the church database), then invite someone as Operator.
    const admin = await person();
    await signIn(admin, BASE, "admin");
    await admin.getByRole("button", { name: /sample sermon/i }).click();
    await admin.getByText("Faith in the Storm").first().waitFor();
    for (let i = 0; i < 30; i++) { const { count } = await adminApi.from("sermons").select("id", { count: "exact", head: true }).eq("church_id", churchId); if (count) break; await wait(500); }
    const { count: synced } = await adminApi.from("sermons").select("id", { count: "exact", head: true }).eq("church_id", churchId);
    ok(synced === 1, "a sermon created on one device is saved to the church database");
    await admin.goto(`${BASE}/app/team`);
    await admin.getByTestId("member-row").first().waitFor({ timeout: 15000 });
    ok(await admin.getByTestId("member-row").count() >= 4, "Team page lists the members with their roles");
    await admin.getByTestId("invite-mode-email").click();
    await admin.locator("#invite-email").fill("e2e-invitee@example.com");
    await admin.locator("#invite-role").selectOption("operator");
    await admin.getByTestId("invite-send").click();
    await admin.getByTestId("invite-created").waitFor({ timeout: 10000 });
    const inviteUrl = await admin.getByTestId("invite-created").getByTestId("invite-copy").getAttribute("data-url");
    ok(/\/invite\/[0-9a-f]{48}$/.test(inviteUrl), "inviting creates a personal link (copy / WhatsApp / email)");
    await admin.getByTestId("pending-invites").getByText("e2e-invitee@example.com").waitFor();
    ok(true, "the invitation is listed as waiting to join");
    await admin.screenshot({ path: `${OUT}/t2-team.png`, fullPage: true });

    // 3. The invitee opens the link, signs in, joins as Operator.
    const inv = await person();
    await inv.goto(inviteUrl);
    await inv.getByTestId("email-submit").waitFor({ timeout: 15000 });
    await inv.getByLabel("Email").fill("e2e-invitee@example.com");
    await inv.getByLabel("Password").fill(process.env.E2E_PASSWORD);
    await inv.getByTestId("email-submit").click();
    await inv.getByTestId("invite-accepted").waitFor({ timeout: 20000 });
    ok(true, "the invitee signs in from the link and the invitation is accepted");
    await inv.screenshot({ path: `${OUT}/t3-invite-accepted.png` });
    await inv.getByTestId("invite-continue").click();
    await inv.getByText("Faith in the Storm").first().waitFor({ timeout: 20000 });
    ok(true, "the new member sees the church's sermons (pulled from the database)");
    ok(await inv.getByRole("button", { name: "Start" }).count() === 1 && await inv.getByRole("link", { name: "Edit" }).count() === 0 && await inv.getByRole("button", { name: /New sermon/ }).count() === 0,
      "Operator: can Start a sermon, can't edit or create");
    await inv.goto(`${BASE}/account`); // old address → profile page
    await inv.waitForURL(/\/profile/);
    ok(/Operator/.test(await inv.getByTestId("my-role").innerText()), "Profile page shows the role (old /account link still works)");

    // 3b. Name menu + profile (D-023)
    await inv.goto(`${BASE}/app`);
    await inv.getByTestId("user-menu").click();
    const menuText = await inv.getByTestId("user-menu-panel").innerText();
    ok(["Profile", "Theme", "Language", "Sign out"].every((w) => menuText.includes(w)), "the name menu has Profile, Theme, Language and Sign out");
    await inv.getByTestId("menu-language").click();
    await inv.getByTestId("lang-te").click();
    ok(/భాష/.test(await inv.getByTestId("user-menu-panel").innerText()), "Language → తెలుగు switches the app right in the menu");
    await inv.getByTestId("lang-en").click();
    await inv.getByTestId("menu-theme").click();
    await inv.getByTestId("theme-dark").click();
    ok(await inv.evaluate(() => document.documentElement.classList.contains("dark")), "Theme → Dark switches right in the menu");
    await inv.getByTestId("theme-light").click();
    await inv.getByTestId("menu-profile").click();
    await inv.getByTestId("profile-form").waitFor();
    ok((await inv.getByTestId("profile-form").getByTestId("avatar-initials").innerText()).length >= 1 && await inv.getByTestId("email-verified").count() === 1, "profile shows initials (no photo yet) and the verified email");
    await inv.getByLabel("First name *").fill("Daniel");
    await inv.getByLabel("Last name").fill("Raju");
    await inv.getByLabel("Display name").fill("Brother Daniel");
    await inv.getByLabel("Mobile number").fill("98765 43210");
    await inv.getByTestId("profile-save").click();
    await inv.getByTestId("profile-msg").waitFor({ timeout: 15000 });
    await inv.getByTestId("profile-msg").getByText(/saved/i).waitFor({ timeout: 15000 });
    ok((await inv.getByTestId("user-menu").innerText()).includes("Brother Daniel") && (await inv.getByTestId("user-menu").getByTestId("avatar-initials").innerText()) === "BD", "display name and initials (BD) show at the top right");
    ok(await inv.getByLabel("Mobile number").inputValue() === "+919876543210" && await inv.getByTestId("phone-unverified").count() === 1, "mobile saved in +91 form, marked not verified yet");
    const png = Buffer.from("iVBORw0KGgoAAAANSUhEUgAAAAgAAAAICAIAAABLbSncAAAAEUlEQVR4nGM4sUADK2IYWhIAOxFkARm1rOgAAAAASUVORK5CYII=", "base64");
    await inv.getByTestId("photo-input").setInputFiles({ name: "me.png", mimeType: "image/png", buffer: png });
    await inv.getByTestId("user-menu").getByTestId("avatar-photo").waitFor({ timeout: 15000 });
    ok(true, "a new photo replaces the initials straight away");
    await inv.screenshot({ path: `${OUT}/t3b-profile.png`, fullPage: true });

    // 3c. Who sees what: the Admin sees the new member's name, photo, email and mobile; an Editor only name + photo.
    await admin.goto(`${BASE}/app/team`);
    const invRow = admin.locator('[data-testid=member-row][data-email="e2e-invitee@example.com"]');
    await invRow.waitFor({ timeout: 15000 });
    ok((await invRow.getByTestId("member-name").innerText()).includes("Brother Daniel") && (await invRow.getByTestId("member-contact").innerText()).includes("+919876543210") && await invRow.getByTestId("avatar-photo").count() === 1,
      "Team page (Admin): display name, photo, email and mobile");
    const editor = await person();
    await signIn(editor, BASE, "editor", "/app/team");
    await editor.getByText("Brother Daniel").first().waitFor({ timeout: 15000 });
    ok((await editor.getByTestId("user-menu").getByTestId("avatar-photo").getAttribute("src")).startsWith("https://lh3.googleusercontent.com/"),
      "signed in with Google and no photo uploaded: the Google picture is the default");
    const edSelf = admin.locator("[data-testid=member-row][data-email='e2e-editor@example.com']");
    ok((await edSelf.getByTestId("avatar-photo").getAttribute("src")).startsWith("https://lh3.googleusercontent.com/"), "the team sees the Google picture too");
    const edRow = editor.locator("[data-testid=member-row]", { hasText: "Brother Daniel" });
    ok(!(await edRow.getByTestId("member-contact").innerText()).includes("+91") && !(await edRow.getByTestId("member-contact").innerText()).includes("@") && await edRow.getByTestId("avatar-photo").count() === 1,
      "Team page (Editor): name and photo, but not email or mobile");
    await editor.context().close();
    await inv.goto(`${BASE}/app/profile`);
    await inv.getByTestId("photo-remove").click();
    await inv.getByTestId("user-menu").getByTestId("avatar-initials").waitFor({ timeout: 15000 });
    ok(true, "removing the photo goes back to initials");

    // 4. Viewer: read-only; a live link falls back to the plan.
    const viewer = await person();
    await signIn(viewer, BASE, "viewer");
    await viewer.getByText("Faith in the Storm").first().waitFor({ timeout: 20000 });
    ok(await viewer.getByRole("button", { name: "Start" }).count() === 0 && await viewer.getByRole("link", { name: "Edit" }).count() === 0, "Viewer: no Start or Edit");
    const sermonHref = await viewer.getByRole("link", { name: /Faith in the Storm/ }).first().getAttribute("href");
    await viewer.goto(`${BASE}${sermonHref}?mode=live`);
    await viewer.getByTestId("notes").waitFor({ timeout: 15000 });
    ok(await viewer.locator("[data-mode=plan]").count() === 1 && await viewer.getByTestId("mode-start").count() === 0, "Viewer opening a live link gets the read-only plan");
    await viewer.goto(`${BASE}/app/settings`);
    await viewer.getByTestId("admin-only-note").waitFor();
    ok(await viewer.getByTestId("settings-save").count() === 0, "Viewer: church settings are admin-only");
    await viewer.goto(`${BASE}/app`);
    await viewer.getByText("Faith in the Storm").first().waitFor();

    // 4b. Link / QR invitation (D-026): for one named person, accepted with any account, once.
    await admin.goto(`${BASE}/app/team`);
    await admin.getByTestId("invite-form").waitFor({ timeout: 15000 });
    ok(await admin.locator("#invite-label").isVisible(), "Link / QR code is the default way to invite");
    await admin.locator("#invite-label").fill("Sister Grace");
    await admin.locator("#invite-role").selectOption("viewer");
    await admin.getByTestId("invite-send").click();
    await admin.getByTestId("invite-created").getByTestId("invite-qr").locator("[role=img] svg").waitFor({ timeout: 10000 });
    const linkUrl = await admin.getByTestId("invite-created").getByTestId("invite-copy").getAttribute("data-url");
    ok(/\/invite\/[0-9a-f]{48}$/.test(linkUrl) && await admin.getByTestId("invite-qr-download").isVisible(), "creating a link shows its QR code (with download) and the link to copy / WhatsApp");
    await admin.screenshot({ path: `${OUT}/t4b-invite-qr.png`, fullPage: true });
    await admin.getByTestId("pending-invites").getByText("Sister Grace").waitFor();
    ok(true, "the link is listed as waiting to join, by name");

    // Someone already on the team opens it: told so, and the link stays unused.
    await viewer.goto(linkUrl);
    await viewer.getByRole("alert").filter({ hasText: /already on this church team/i }).waitFor({ timeout: 15000 });
    const { data: still } = await adminApi.from("invitations").select("accepted_at").eq("token", linkUrl.split("/").pop()).single();
    ok(still.accepted_at === null, "a current member opening the link doesn't use it up");
    await viewer.goto(`${BASE}/app`);
    await viewer.getByText("Faith in the Storm").first().waitFor({ timeout: 20000 });

    // The person it's for signs in with their own (any) email and joins with the role.
    await outsider.goto(linkUrl);
    await outsider.getByTestId("invite-preview").waitFor({ timeout: 15000 });
    const pv = await outsider.getByTestId("invite-preview").innerText();
    ok(/E2E Test Church/.test(pv) && /Viewer/.test(pv) && /Sister Grace/.test(pv), `the link says which church, role and person it's for (${pv.replace(/\s+/g, " ")})`);
    await outsider.getByTestId("invite-accepted").waitFor({ timeout: 20000 });
    ok(true, "signed in with a different email than anyone was invited with: accepted");
    await outsider.getByTestId("invite-continue").click();
    await outsider.getByText("Faith in the Storm").first().waitFor({ timeout: 20000 });
    ok(await outsider.getByRole("button", { name: "Start" }).count() === 0, "they joined with the link's role (Viewer: no Start)");
    await admin.goto(`${BASE}/app/team`);
    await admin.locator("[data-testid=member-row][data-email='e2e-outsider@example.com']").getByText("Sister Grace").waitFor({ timeout: 15000 });
    ok(await admin.getByTestId("pending-invites").getByText("Sister Grace").count() === 0, "the new member starts with the name from the link; the link leaves the waiting list");

    // Used: anyone opening it again is told so.
    const late = await person();
    await late.goto(linkUrl);
    await late.getByTestId("invite-unusable").waitFor({ timeout: 15000 });
    ok(/already been used/.test(await late.getByTestId("invite-unusable").innerText()), "the link works once: opening it again says it's been used");
    await late.context().close();
    await adminApi.from("user_roles").delete().eq("church_id", churchId).eq("user_id", out.user.id);

    // 5. Live sync: the admin edits the title; the viewer's list updates without reloading.
    await admin.goto(`${BASE}${sermonHref}?mode=edit`);
    await admin.getByLabel("Topic / title", { exact: true }).fill("Faith in the Storm (updated)");
    await admin.getByRole("button", { name: "Save", exact: true }).click();
    await viewer.getByText("Faith in the Storm (updated)").first().waitFor({ timeout: 20000 });
    ok(true, "an edit on one device appears on another person's screen live (no reload)");

    // 5b. Offline: a change made with no internet waits on the device, then syncs when back online.
    await admin.goto(`${BASE}/app/notices`);
    await admin.getByTestId("notice-new").waitFor({ timeout: 15000 });
    await admin.context().setOffline(true);
    await admin.getByTestId("notice-new").click();
    await admin.getByLabel("Title", { exact: true }).fill("Offline notice");
    await admin.getByTestId("notice-save").click();
    await admin.getByTestId("notices-active").getByText("Offline notice").waitFor();
    await admin.locator("[data-testid=sync-status][data-state=offline]").waitFor({ timeout: 10000 });
    const pendingOffline = Number(await admin.getByTestId("sync-status").getAttribute("data-pending"));
    const { count: before } = await adminApi.from("notices").select("id", { count: "exact", head: true }).eq("church_id", churchId);
    ok(pendingOffline >= 1 && before === 0, `offline: the notice is kept on the device and waits to sync (${pendingOffline} waiting)`);
    await admin.context().setOffline(false);
    let after = 0;
    for (let i = 0; i < 30 && !after; i++) { await wait(500); ({ count: after } = await adminApi.from("notices").select("id", { count: "exact", head: true }).eq("church_id", churchId)); }
    ok(after === 1, "back online: the waiting change reaches the church database");

    // 5c. Sample sermons: each click adds a different one (sample 1 was renamed above and still counts); disabled at 5.
    await admin.goto(`${BASE}/app`);
    const btn = admin.getByTestId("sample-add");
    await admin.locator("[data-testid=sample-add][data-added='1']").waitFor({ timeout: 15000 });
    for (let n = 2; n <= 5; n++) {
      await btn.click();
      await admin.locator(`[data-testid=sample-add][data-added='${n}']`).waitFor({ timeout: 10000 });
    }
    ok(await btn.isDisabled() && await admin.getByTestId("samples-done").count() === 1, "after 5 samples the button is disabled and says all 5 are added");
    ok(/All 5 sample sermons/.test(await btn.locator("xpath=..").getAttribute("title")), "hovering the disabled button explains why");
    let rows = [];
    for (let i = 0; i < 30; i++) { ({ data: rows } = await adminApi.from("sermons").select("data").eq("church_id", churchId).is("deleted_at", null)); if (rows.length >= 5) break; await wait(500); }
    const keys = rows.map((r) => r.data.sampleKey).filter(Boolean);
    ok(keys.length === 5 && new Set(keys).size === 5 && new Set(rows.map((r) => r.data.title)).size === rows.length, `five different sample sermons, none repeated (${keys.sort().join(", ")})`);
    await admin.screenshot({ path: `${OUT}/t5c-samples.png`, fullPage: true });

    // 6. Admin changes the invitee to Viewer, then removes them.
    await admin.goto(`${BASE}/app/team`);
    const row = admin.locator('[data-testid=member-row][data-email="e2e-invitee@example.com"]');
    await row.waitFor({ timeout: 15000 });
    await row.getByTestId("member-role").selectOption("viewer");
    await wait(1500);
    await inv.goto(`${BASE}/app`);
    await inv.getByText("Faith in the Storm").first().waitFor({ timeout: 20000 });
    ok(await inv.getByRole("button", { name: "Start" }).count() === 0, "changing someone's role takes effect (Operator → Viewer: no Start)");
    admin.once("dialog", (d) => d.accept());
    await row.getByTestId("member-remove").click();
    await wait(1500);
    await inv.goto(`${BASE}/app`);
    await inv.getByTestId("no-access").waitFor({ timeout: 15000 });
    ok(true, "removing someone from the team ends their access");
    const { data: last } = await adminApi.from("user_roles").select("user_id").eq("church_id", churchId).eq("role", "super_admin");
    ok(last.length >= 1, "the church keeps its admin");
  } catch (e) {
    console.log("FAIL  " + e.message.split("\n")[0]);
    process.exitCode = 1;
  } finally {
    ok(errors.length === 0, `no page errors ${errors.join(" | ")}`);
    await browser.close().catch(() => {});
    setTimeout(() => process.exit(process.exitCode ?? 0), 300);
  }
})();
