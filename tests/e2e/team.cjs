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

(async () => {
  if (!process.env.E2E_PASSWORD) throw new Error("Set E2E_PASSWORD");
  const { c: adminApi, churchId } = await resetTestChurch();
  // The invitee starts outside the team.
  const invitee = await client("invitee");
  const { data: me } = await invitee.auth.getUser();
  await adminApi.from("user_roles").delete().eq("church_id", churchId).eq("user_id", me.user.id);

  const browser = await chromium.launch({ ...browserProxy() });
  const errors = [];
  const person = async () => {
    const ctx = await browser.newContext({ viewport: { width: 1280, height: 860 } });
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
    await admin.goto(`${BASE}/team`);
    await admin.getByTestId("member-row").first().waitFor({ timeout: 15000 });
    ok(await admin.getByTestId("member-row").count() >= 4, "Team page lists the members with their roles");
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
    await inv.goto(`${BASE}/account`);
    ok(/Operator/.test(await inv.getByTestId("my-role").innerText()), "Account page shows the role");

    // 4. Viewer: read-only; a live link falls back to the plan.
    const viewer = await person();
    await signIn(viewer, BASE, "viewer");
    await viewer.getByText("Faith in the Storm").first().waitFor({ timeout: 20000 });
    ok(await viewer.getByRole("button", { name: "Start" }).count() === 0 && await viewer.getByRole("link", { name: "Edit" }).count() === 0, "Viewer: no Start or Edit");
    const sermonHref = await viewer.getByRole("link", { name: /Faith in the Storm/ }).first().getAttribute("href");
    await viewer.goto(`${BASE}${sermonHref}?mode=live`);
    await viewer.getByTestId("notes").waitFor({ timeout: 15000 });
    ok(await viewer.locator("[data-mode=plan]").count() === 1 && await viewer.getByTestId("mode-start").count() === 0, "Viewer opening a live link gets the read-only plan");
    await viewer.goto(`${BASE}/settings`);
    await viewer.getByTestId("admin-only-note").waitFor();
    ok(await viewer.getByTestId("settings-save").count() === 0, "Viewer: church settings are admin-only");
    await viewer.goto(`${BASE}/`);
    await viewer.getByText("Faith in the Storm").first().waitFor();

    // 5. Live sync: the admin edits the title; the viewer's list updates without reloading.
    await admin.goto(`${BASE}${sermonHref}?mode=edit`);
    await admin.getByLabel("Topic / title", { exact: true }).fill("Faith in the Storm (updated)");
    await admin.getByRole("button", { name: "Save", exact: true }).click();
    await viewer.getByText("Faith in the Storm (updated)").first().waitFor({ timeout: 20000 });
    ok(true, "an edit on one device appears on another person's screen live (no reload)");

    // 5b. Offline: a change made with no internet waits on the device, then syncs when back online.
    await admin.goto(`${BASE}/notices`);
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

    // 6. Admin changes the invitee to Viewer, then removes them.
    await admin.goto(`${BASE}/team`);
    const row = admin.locator('[data-testid=member-row][data-email="e2e-invitee@example.com"]');
    await row.waitFor({ timeout: 15000 });
    await row.getByTestId("member-role").selectOption("viewer");
    await wait(1500);
    await inv.goto(`${BASE}/`);
    await inv.getByText("Faith in the Storm").first().waitFor({ timeout: 20000 });
    ok(await inv.getByRole("button", { name: "Start" }).count() === 0, "changing someone's role takes effect (Operator → Viewer: no Start)");
    admin.once("dialog", (d) => d.accept());
    await row.getByTestId("member-remove").click();
    await wait(1500);
    await inv.goto(`${BASE}/`);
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
