// End-to-end test of the church website (D-028): public pages (English, Bible verses Telugu first), old links, the prayer
// form, and the Website tab in the app (draft → preview → publish → history) with website roles.
// The public pages show the real church (read only); everything that writes uses the "E2E Test Church".
// Usage: npm run build && NODE_USE_ENV_PROXY=1 npm start -- -p 3100
//        E2E_PASSWORD='<e2e accounts password>' NODE_USE_ENV_PROXY=1 npm run test:e2e:website [screenshot-dir]
const { chromium } = require("playwright");
const path = require("node:path");
const fs = require("node:fs");
const { URL: SB_URL, KEY, browserProxy, client, resetTestChurch, signIn } = require("./supa.cjs");

const BASE = process.env.BASE_URL || "http://localhost:3100";
const OUT = process.argv[2] || path.join(__dirname, "screenshots");
fs.mkdirSync(OUT, { recursive: true });
const ok = (cond, msg) => { console.log(`${cond ? "PASS" : "FAIL"}  ${msg}`); if (!cond) process.exitCode = 1; };

(async () => {
  if (!process.env.E2E_PASSWORD) throw new Error("Set E2E_PASSWORD");
  const { c: adminApi, churchId } = await resetTestChurch();
  const viewerApi = await client("viewer");
  const { data: v } = await viewerApi.auth.getUser();
  await adminApi.from("user_roles").delete().eq("church_id", churchId).eq("user_id", v.user.id).in("role", ["website_editor", "website_publisher"]);

  const browser = await chromium.launch({ ...browserProxy() });
  const errors = [];
  const person = async (viewport = { width: 1280, height: 860 }) => {
    const ctx = await browser.newContext({ viewport });
    const page = await ctx.newPage();
    page.on("pageerror", (e) => errors.push(e.message));
    return page;
  };
  try {
    // 1. Public pages: open to everyone, every page loads.
    const visitor = await person();
    for (const p of ["/", "/about", "/visit", "/give", "/prayer", "/sermons", "/live", "/notices", "/privacy"]) {
      const res = await visitor.goto(BASE + p);
      ok(res.status() === 200 && (await visitor.getByTestId("site-header").count()) + (p === "/privacy" ? 1 : 0) > 0, `public page ${p} opens without signing in`);
    }
    await visitor.goto(BASE + "/");
    const hero = await visitor.getByTestId("site-hero").innerText();
    const nav = await visitor.getByTestId("site-header").innerText();
    ok(/Welcome/.test(hero) && /About/.test(nav) && !/[\u0C00-\u0C7F]/.test(hero), `the website is in English (${hero})`);
    const verse = visitor.getByTestId("site-verse").first().locator("blockquote p");
    const [first, second] = [await verse.nth(0).innerText(), await verse.nth(1).innerText()];
    ok(/[\u0C00-\u0C7F]/.test(first) && /^[\x00-\x7F’]+$/.test(second), "Bible verses: Telugu first, English underneath");
    ok(await visitor.getByTestId("site-lang").count() === 0, "there is no language switch");
    ok(await visitor.getByTestId("site-social").getByRole("link", { name: "YouTube" }).count() === 1, "the footer links to the church's YouTube channel");
    await visitor.goto(BASE + "/about");
    const bitext = visitor.getByTestId("site-bitext").first();
    ok(/[\u0C00-\u0C7F]/.test(await bitext.innerText()) && /God's Word|Holy Spirit/.test(await bitext.innerText()), "About: English with the Telugu beside it");
    ok(await visitor.getByTestId("site-pillars").locator("> div").count() === 7, "About: the seven marks of the Acts 2 church");
    await visitor.screenshot({ path: `${OUT}/w1b-about.png`, fullPage: true });
    await visitor.screenshot({ path: `${OUT}/w1-home.png`, fullPage: true });
    await visitor.getByTestId("site-account").click();
    await visitor.waitForURL(/\/login/);
    ok(true, "Sign in on the website leads to the sign-in page");

    // 2. Old links still work; the team app is under /app and needs signing in.
    for (const [from, to] of [["/team", "/app/team"], ["/settings", "/app/settings"], ["/profile", "/app/profile"], ["/sermons/abc?mode=edit", "/app/sermons/abc"]]) {
      const r = await visitor.request.get(BASE + from, { maxRedirects: 0 });
      ok([307, 308].includes(r.status()) && (r.headers().location || "").includes(to), `${from} → ${to}`);
    }
    await visitor.goto(BASE + "/sermons/not-a-website-sermon");
    await visitor.getByTestId("site-sermon-missing").getByRole("link", { name: /open it in the app/ }).waitFor();
    ok(true, "an old team link to a sermon that isn't on the website offers the app");
    const app = await visitor.request.get(BASE + "/app", { maxRedirects: 0 });
    ok(app.status() === 307 && app.headers().location.includes("/login"), "the team app asks visitors to sign in");
    const prev = await visitor.request.get(BASE + "/site-preview", { maxRedirects: 0 });
    ok(prev.status() === 307, "the website preview is for signed-in editors only");

    // 3. Phones: no sideways scrolling; the menu lists the pages.
    const phone = await person({ width: 375, height: 760 });
    for (const p of ["/", "/visit", "/give", "/prayer", "/sermons"]) {
      await phone.goto(BASE + p);
      const [sw, cw] = await phone.evaluate(() => [document.documentElement.scrollWidth, document.documentElement.clientWidth]);
      ok(sw <= cw, `${p} fits a phone screen (${sw}/${cw})`);
    }
    await phone.getByTestId("site-menu").click();
    ok(await phone.getByRole("navigation", { name: "Main" }).last().getByRole("link", { name: /Prayer|ప్రార్థన/ }).isVisible(), "phone menu opens with the pages");
    await phone.screenshot({ path: `${OUT}/w2-phone-menu.png` });

    // 4. Prayer form: checks the text; a bot filling the hidden field gets "sent" but nothing is stored.
    await visitor.goto(BASE + "/prayer");
    await visitor.getByTestId("prayer-form").locator("textarea").fill("a");
    await visitor.getByTestId("prayer-send").click();
    await visitor.getByTestId("prayer-form").getByRole("alert").waitFor();
    ok(true, "a too-short prayer request is refused with a message");
    await visitor.getByTestId("prayer-form").locator("textarea").fill("Please pray for the e2e test (bot).");
    await visitor.locator('input[name="website"]').evaluate((el) => {
      const set = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value").set;
      set.call(el, "spam"); el.dispatchEvent(new Event("input", { bubbles: true }));
    });
    await visitor.getByTestId("prayer-send").click();
    await visitor.getByTestId("prayer-sent").waitFor();
    ok(true, "the form says thank you");
    // The database function, for the test church (as a visitor, without signing in).
    const { createClient } = await import("@supabase/supabase-js");
    const anon = createClient(SB_URL, KEY, { auth: { persistSession: false } });
    const sent = await anon.rpc("submit_prayer_request", { p_slug: "e2e-test-church", p_name: "E2E", p_contact: "", p_body: "Please pray for the e2e test.", p_anonymous: false });
    ok(!sent.error, "a visitor's prayer request is stored for the church");
    const short = await anon.rpc("submit_prayer_request", { p_slug: "e2e-test-church", p_name: "", p_contact: "", p_body: "x", p_anonymous: false });
    ok(!!short.error, "the database refuses a request that is too short");
    const { data: reqs } = await adminApi.from("prayer_requests").select("body, visibility").eq("church_id", churchId);
    ok(reqs?.length === 1 && reqs[0].visibility === "prayer_team", "only the real request arrived, for the prayer team (the bot's didn't)");
    const pastor = await person();
    await signIn(pastor, BASE, "admin", "/app/prayer");
    await pastor.getByTestId("prayer-request").filter({ hasText: "Please pray for the e2e test." }).waitFor();
    ok(/from the website/.test(await pastor.getByTestId("prayer-request").first().innerText()), "the Admin reads the request under Prayer requests, marked as from the website");
    await pastor.getByTestId("prayer-status").first().selectOption("praying");
    let praying = false;
    for (let i = 0; i < 20 && !praying; i++) { const { data } = await adminApi.from("prayer_requests").select("status").eq("church_id", churchId); praying = data?.[0]?.status === "praying"; if (!praying) await new Promise((r) => setTimeout(r, 300)); }
    ok(praying, "its status can be set to Praying");
    await pastor.context().close();
    const peek = await anon.from("prayer_requests").select("id").eq("church_id", churchId);
    ok(!peek.data?.length, "visitors can't read prayer requests");
    const sitePeek = await anon.from("site_pages").select("page");
    ok(!!sitePeek.error || !sitePeek.data?.length, "visitors can't read website drafts");

    // 5. Website tab (Admin): edit → save draft → preview → publish → history.
    const admin = await person();
    await signIn(admin, BASE, "admin");
    await admin.getByRole("link", { name: /Website/ }).first().click();
    await admin.getByTestId("website-editor").waitFor();
    await admin.getByTestId("site-status").filter({ hasNotText: /^$/ }).waitFor();
    const title = `E2E welcome ${Date.now().toString(36)}`;
    await admin.getByTestId("site-field-heroTitle").locator('[data-lang="en"]').fill(title);
    await admin.getByTestId("site-save").click();
    await admin.getByTestId("site-message").filter({ hasText: /saved/i }).waitFor();
    ok(/aren't live|Not published/.test(await admin.getByTestId("site-status").innerText()), "a saved draft is not live yet");
    const [preview] = await Promise.all([admin.context().waitForEvent("page"), admin.getByTestId("site-preview").click()]);
    await preview.waitForURL(/\/site-preview/);
    await preview.getByTestId("site-hero").waitFor();
    ok((await preview.getByTestId("site-hero").innerText()).includes(title), "Preview shows the draft");
    ok(/Preview/.test(await preview.getByTestId("site-header").innerText()), "Preview is marked as a preview");
    await preview.screenshot({ path: `${OUT}/w3-preview.png` });
    await preview.close();
    await admin.getByTestId("site-publish").click();
    await admin.getByTestId("site-message").filter({ hasText: /Published/ }).waitFor();
    ok(/Live since/.test(await admin.getByTestId("site-status").innerText()), "after Publish the page is live");
    const { data: pub } = await anon.rpc("public_site", { p_slug: "e2e-test-church" });
    ok(pub?.pages?.home?.heroTitle?.en === title, "the published text is what visitors get");
    await admin.getByTestId("site-history").click();
    await admin.getByTestId("site-history-list").getByRole("button").first().waitFor();
    ok(true, "published versions are listed");
    await admin.screenshot({ path: `${OUT}/w4-editor.png` });

    // 5b. Photos and social links (D-030).
    const PNG = Buffer.from("iVBORw0KGgoAAAANSUhEUgAAAAgAAAAICAIAAABLbSncAAAAEUlEQVR4nGNwav2CFTEMLQkAGc1uwRO7N3AAAAAASUVORK5CYII=", "base64");
    await admin.getByTestId("site-page-about").click();
    await admin.locator("[data-testid=site-fields][data-ready]").waitFor();
    const photo = admin.getByTestId("photo-about-photo");
    await photo.getByTestId("photo-input").setInputFiles({ name: "church.png", mimeType: "image/png", buffer: PNG });
    await photo.getByTestId("photo-preview").waitFor({ timeout: 20000 });
    const src = await photo.getByTestId("photo-preview").getAttribute("src");
    ok(/\/storage\/v1\/object\/public\/site-media\/[0-9a-f-]{36}\/about-photo-/.test(src), "a photo uploads to the church's public website folder");
    ok((await admin.request.get(src)).ok(), "the uploaded photo can be opened by anyone");
    await admin.getByTestId("site-save").click();
    await admin.getByTestId("site-message").filter({ hasText: /saved/i }).waitFor();
    // Wait until the draft really holds the new photo (an earlier "saved" message can still be on screen).
    for (let i = 0; i < 40; i++) {
      const { data: about } = await adminApi.from("site_pages").select("draft").eq("church_id", churchId).eq("page", "about").maybeSingle();
      if (about?.draft?.photo?.en === src) break;
      await admin.waitForTimeout(250);
    }
    const [aboutPreview] = await Promise.all([admin.context().waitForEvent("page"), admin.getByTestId("site-preview").click()]);
    await aboutPreview.getByTestId("site-about-photo").waitFor();
    ok((await aboutPreview.getByTestId("site-about-photo").getAttribute("src")) === src, "the About page shows the photo");
    await aboutPreview.close();
    const anonUpload = await anon.storage.from("site-media").upload(`${churchId}/hack.jpg`, PNG, { contentType: "image/png" });
    ok(!!anonUpload.error, "visitors can't upload website photos");
    await admin.getByTestId("site-page-site").click();
    await admin.locator("[data-testid=site-fields][data-ready]").waitFor();
    await admin.getByTestId("site-field-facebook").locator("input").fill("https://www.facebook.com/e2e-test-church");
    await admin.getByTestId("site-field-shortsMode").locator("select").selectOption("popular");
    // YouTube on the website (D-033): settings, and fixing a video in a slot.
    ok((await admin.getByTestId("site-section").allTextContents()).includes("YouTube on the website"), "Whole website: a 'YouTube on the website' section");
    await admin.getByTestId("site-field-shortsCount").locator("select").selectOption("4");
    ok(await admin.locator("[data-testid^=yt-short-][data-value]").count() === 4, "Shorts slots: one per Short shown (4)");
    ok(await admin.getByTestId("site-field-shortMaxMinutes").locator("select").inputValue() === "5", "Shorts length limit defaults to 5 minutes");
    ok(["60", "120"].includes(await admin.getByTestId("site-field-shortsRefresh").locator("select").inputValue()), "Shorts are checked hourly by default (or as last set by this test)");
    await admin.getByTestId("site-field-shortsRefresh").locator("select").selectOption("120");
    await admin.getByTestId("yt-short-2-paste").fill("https://www.youtube.com/shorts/AbCdEfGhIj0");
    await admin.getByTestId("yt-short-2-use").click();
    ok(await admin.getByTestId("yt-short-2").getAttribute("data-value") === "AbCdEfGhIj0", "a pasted Shorts link fixes slot 2");
    await admin.getByTestId("yt-featured-paste").fill("not a link");
    await admin.getByTestId("yt-featured-use").click();
    ok(await admin.getByText("That isn't a YouTube video link.").isVisible(), "a wrong link is refused");
    await admin.getByTestId("yt-featured-paste").fill("https://youtu.be/ZyXwVuTsRq9");
    await admin.getByTestId("yt-featured-use").click();
    ok((await admin.getByTestId("yt-shorts-summary").textContent()).includes("1 of 4"), "the Shorts row says how many slots are fixed");
    await admin.getByTestId("site-field-youtube").scrollIntoViewIfNeeded();
    await admin.screenshot({ path: `${OUT}/w4b-youtube-settings.png`, fullPage: true });
    await admin.getByTestId("site-publish").click();
    await admin.getByTestId("site-message").filter({ hasText: /Published/ }).waitFor();
    const { data: pubYt } = await anon.rpc("public_site", { p_slug: "e2e-test-church" });
    ok(pubYt?.pages?.site?.shortsPins?.en === ",AbCdEfGhIj0" && pubYt?.pages?.site?.featuredPin?.en === "ZyXwVuTsRq9" && pubYt?.pages?.site?.shortsRefresh?.en === "120", "fixed slots and the refresh setting are published");
    await admin.reload();
    await admin.getByTestId("site-page-site").click();
    await admin.locator("[data-testid=site-fields][data-ready]").waitFor();
    ok(await admin.getByTestId("yt-short-2").getAttribute("data-value") === "AbCdEfGhIj0", "a fixed slot is kept after reloading");
    await admin.getByTestId("yt-shorts-reset").click();
    await admin.getByTestId("yt-featured-select").selectOption("");
    await admin.getByTestId("site-field-shortsRefresh").locator("select").selectOption("60");
    ok(await admin.getByTestId("yt-short-2").getAttribute("data-value") === "" && await admin.getByTestId("yt-featured").getAttribute("data-value") === "", "slots go back to Automatic");
    await admin.getByTestId("site-publish").click();
    await admin.getByTestId("site-message").filter({ hasText: /Published/ }).waitFor();
    const { data: pub2 } = await anon.rpc("public_site", { p_slug: "e2e-test-church" });
    ok(pub2?.pages?.site?.facebook?.en === "https://www.facebook.com/e2e-test-church" && pub2?.pages?.site?.shortsMode?.en === "popular", "social links and the Shorts setting are published");
    // Themes (D-034): a theme previewed, fixed in Settings, and the app's colours.
    {
      const pv = await admin.context().newPage();
      await pv.goto(BASE + "/site-preview?theme=pentecost");
      ok(await pv.getByTestId("site").getAttribute("data-theme-id") === "pentecost" && await pv.getByTestId("site").getAttribute("data-site-theme") === "pentecost", "Themes: the preview shows a chosen theme");
      ok(/Pentecost/.test(await pv.getByTestId("site-greeting").innerText()) && await pv.getByTestId("site-motif").count() === 1, "Themes: a festival theme has its greeting and art");
      await pv.screenshot({ path: `${OUT}/w4c-theme-pentecost.png` });
      await adminApi.from("sermon_settings").upsert({ church_id: churchId, data: { address: "Manikonda, Hyderabad", theme: { together: true, website: { base: "teal", festivals: false, pin: "", pinUntil: "" }, greeting: true } } });
      await pv.goto(BASE + "/site-preview");
      ok(await pv.getByTestId("site").getAttribute("data-theme-id") === "teal" && await pv.getByTestId("site-greeting").count() === 0, "Themes: an everyday theme with festivals off, and no greeting");
      await pv.close();
      await admin.goto(BASE + "/app/settings");
      await admin.getByTestId("theme-settings").waitFor();
      ok(await admin.getByTestId("church-calendar").locator("[data-testid^=theme-fest-][type=checkbox]").count() === 16, "Settings → Themes lists the 16 festivals and seasons");
      ok(/Apr|Mar/.test(await admin.getByTestId("theme-fest-easter-date").innerText()), "Settings → Themes shows when Easter comes next");
      await admin.getByTestId("theme-separate").check();
      await admin.getByTestId("theme-pin-app").selectOption("royal");
      await admin.getByTestId("settings-save").click();
      await admin.waitForFunction(() => document.documentElement.getAttribute("data-app-theme") === "royal");
      ok(true, "Themes: a theme fixed for the app colours the app at once");
      await admin.getByTestId("theme-choice-app").screenshot({ path: `${OUT}/w4d-theme-settings.png` });
      await admin.getByTestId("theme-pin-app").selectOption("");
      await admin.getByTestId("theme-together").check();
      await admin.getByTestId("theme-festivals-website").check();
      await admin.getByTestId(`theme-base-website-classic`).click();
      await admin.getByTestId("settings-save").click();
      await admin.waitForFunction(() => !["royal", "teal"].includes(document.documentElement.getAttribute("data-app-theme") ?? ""));
      ok(true, "Themes: back to automatic");
    }
    // Notices with a banner and a button (D-031), as visitors and the preview see them.
    const noticeId = `e2e-notice-${Date.now().toString(36)}`;
    await adminApi.from("notices").insert({ id: noticeId, church_id: churchId, data: {
      id: noticeId, churchId: "default", title: "E2E Year-End Prayers", titleTe: "", details: "Every evening on Google Meet.",
      when: "2099-12-01T19:30", until: "2099-12-31", onWebsite: true, image: "/banners/year-end-prayers-2026.jpg",
      link: "https://meet.google.com/abc-defg-hij", linkLabel: "", createdAt: 1, updatedAt: 1 } });
    const { data: pub3 } = await anon.rpc("public_site", { p_slug: "e2e-test-church" });
    const n3 = pub3?.notices?.find((n) => n.id === noticeId);
    ok(n3?.image === "/banners/year-end-prayers-2026.jpg" && n3?.link.includes("meet.google.com"), "a notice's banner and link reach the website");
    const noticesPreview = await admin.context().newPage();
    await noticesPreview.goto(BASE + "/site-preview/notices");
    const card = noticesPreview.getByTestId("site-notice").filter({ hasText: "E2E Year-End Prayers" });
    await card.waitFor();
    ok(await card.getByTestId("site-notice-banner").isVisible(), "Notices: the notice shows its banner");
    ok(/1 – 31 December 2099 · 7:30 PM/.test(await card.innerText()), "Notices: the dates read as a range with the daily time");
    const meet = card.getByTestId("site-notice-link");
    ok(/Join on Google Meet/.test(await meet.innerText()) && (await meet.getAttribute("target")) === "_blank", "Notices: a Meet link becomes 'Join on Google Meet' and opens in a new tab");
    await noticesPreview.screenshot({ path: `${OUT}/w5-notices.png`, fullPage: true });
    await adminApi.from("sermon_settings").upsert({ church_id: churchId, data: { address: "Manikonda, Hyderabad" } });
    await noticesPreview.goto(BASE + "/site-preview/visit");
    const openMap = noticesPreview.getByTestId("site-open-map");
    ok((await openMap.getAttribute("target")) === "_blank" && /new tab/.test(await openMap.innerText()), "Visit: 'Open in Google Maps' opens a new tab and says so");
    ok((await noticesPreview.getByTestId("site-directions").getAttribute("href")).includes("/maps/dir/"), "Visit: 'Get directions' opens Google Maps directions");
    await noticesPreview.close();
    await adminApi.from("notices").delete().eq("id", noticeId);

    // The venue's Google Maps link: only Google Maps addresses are fetched.
    await admin.getByTestId("site-page-visit").click();
    await admin.locator("[data-testid=site-fields][data-ready]").waitFor();
    await admin.getByTestId("site-field-mapsUrl").locator("input").fill("https://example.com/not-maps");
    await admin.getByTestId("maps-fetch").click();
    await admin.getByTestId("site-message").filter({ hasText: /isn't a Google Maps link/ }).waitFor();
    ok(true, "Visit: a link that isn't Google Maps is refused with a hint");
    const embedCode = '<iframe src="https://www.google.com/maps/embed?pb=!1m18!1m12!1m3!1d15228.89!2d78.3463845871582!3d17.40107050000002!2m3!1f0!2f0!3f0!3m2!1i1024!2i768!4f13.1!3m3!1m2!1s0x3bcb95004ffd8549%3A0xc68b9e5b5d70d159!2sThe%20Skyvue%20Restaurant%20%26%20Banquet%20Hall!5e0!3m2!1sen!2sin!4v1!5m2!1sen!2sin" width="600" height="450"></iframe>';
    await admin.getByTestId("site-field-placeName").locator("input").fill("");
    await admin.getByTestId("site-field-mapEmbed").locator("textarea").fill(embedCode);
    await admin.getByTestId("site-message").filter({ hasText: /Map read/ }).waitFor();
    ok(await admin.getByTestId("site-field-placeName").locator("input").inputValue() === "The Skyvue Restaurant & Banquet Hall", "Visit: pasting Google Maps' embed code fills in the venue's name");
    ok(await admin.getByTestId("maps-embed-preview").isVisible() && (await admin.getByTestId("site-field-mapEmbed").locator("textarea").inputValue()).startsWith("https://www.google.com/maps/embed?pb="), "Visit: the embed code is kept as the map's address, with a preview");
    ok(await admin.getByTestId("maps-pin").isVisible(), "Visit: the pin is read from the embed code");

    // Clean up the test photos.
    const { data: files } = await adminApi.storage.from("site-media").list(churchId);
    if (files?.length) await adminApi.storage.from("site-media").remove(files.map((f) => `${churchId}/${f.name}`));

    // 6. Show a sermon and a notice on the website.
    await admin.goto(BASE + "/app");
    await admin.getByRole("button", { name: /sample sermon/i }).click();
    await admin.getByText("Faith in the Storm").first().waitFor();
    await admin.goto(BASE + "/app/website");
    await admin.getByTestId("site-sermon-toggle").first().click();
    await admin.locator('[data-testid="site-sermon-toggle"]:checked').first().waitFor();
    let listed = false;
    for (let i = 0; i < 30 && !listed; i++) { const { data } = await anon.rpc("public_site", { p_slug: "e2e-test-church" }); listed = data?.sermons?.length === 1; if (!listed) await new Promise((r) => setTimeout(r, 500)); }
    ok(listed, "a ticked sermon appears in the website's data");

    // 7. Website roles: a Viewer can't edit; as "writes drafts" they can save but not publish.
    const viewer = await person();
    await signIn(viewer, BASE, "viewer");
    ok(await viewer.getByRole("link", { name: /Website/ }).count() === 0, "a Viewer has no Website tab");
    await viewer.goto(BASE + "/app/prayer");
    await viewer.getByText(/doesn't include this page/).waitFor();
    ok(true, "a Viewer can't open prayer requests");
    await viewer.goto(BASE + "/app");
    await admin.goto(BASE + "/app/team");
    const row = admin.locator('[data-testid="member-row"][data-email="e2e-viewer@example.com"]');
    await row.getByTestId("member-website").selectOption("editor");
    await row.getByTestId("member-website").filter({ has: admin.locator('option[value="editor"]:checked') }).waitFor();
    ok(true, "the Admin gives the Viewer the website role 'writes drafts'");
    await viewer.reload();
    await viewer.getByRole("link", { name: /Website/ }).first().click();
    await viewer.getByTestId("website-editor").waitFor();
    ok(await viewer.getByTestId("site-publish").count() === 0, "a website editor has Save draft but no Publish");
    await viewer.getByTestId("site-page-about").click();
    await viewer.locator("[data-testid=site-fields][data-ready]").waitFor();
    await viewer.getByTestId("site-field-intro").locator('[data-lang="en"]').fill("Draft by the website editor");
    await viewer.getByTestId("site-save").click();
    await viewer.getByTestId("site-message").filter({ hasText: /saved/i }).waitFor();
    ok(true, "a website editor saves a draft");
    const vApi = await client("viewer");
    const denied = await vApi.rpc("publish_site_page", { p_church: churchId, p_page: "about" });
    ok(!!denied.error, "the database refuses Publish from a website editor");
    const sneak = await vApi.from("site_pages").update({ published: { intro: { en: "x", te: "x" } } }).eq("church_id", churchId).eq("page", "about");
    ok(!!sneak.error, "a website editor can't write the published version directly");
    await row.getByTestId("member-website").selectOption("none");
  } catch (e) {
    console.error(e);
    process.exitCode = 1;
  } finally {
    await adminApi.from("user_roles").delete().eq("church_id", churchId).eq("user_id", v.user.id).in("role", ["website_editor", "website_publisher"]);
    ok(errors.length === 0, `no page errors ${errors.join(" | ")}`);
    await browser.close();
  }
})();
