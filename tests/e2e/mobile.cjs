// Phones and tablets (D-025): no page wider than the screen, the bottom tab bar, and the sermon page's
// compact layout (dock, tools row, screens panel, End sermon placement, landscape, wake lock).
// Usage: npm run build && NODE_USE_ENV_PROXY=1 npm start -- -p 3100
//        E2E_PASSWORD='<e2e accounts password>' NODE_USE_ENV_PROXY=1 npm run test:e2e:mobile [screenshot-dir]
const { chromium } = require("playwright");
const path = require("node:path");
const fs = require("node:fs");
const { browserProxy, resetTestChurch, signIn } = require("./supa.cjs");

const BASE = process.env.BASE_URL || "http://localhost:3100";
const OUT = process.argv[2] || path.join(__dirname, "screenshots");
fs.mkdirSync(OUT, { recursive: true });
const ok = (cond, msg) => { console.log(`${cond ? "PASS" : "FAIL"}  ${msg}`); if (!cond) process.exitCode = 1; };
const PHONE = { width: 390, height: 844 }, NARROW = { width: 360, height: 760 }, LAND = { width: 844, height: 390 }, TABLET = { width: 820, height: 1180 };

(async () => {
  if (!process.env.E2E_PASSWORD) throw new Error("Set E2E_PASSWORD");
  await resetTestChurch();
  const browser = await chromium.launch({ ...browserProxy() });
  const ctx = await browser.newContext({ viewport: PHONE, isMobile: true, hasTouch: true });
  // Record wake-lock requests (headless browsers may not have the real API).
  await ctx.addInitScript(() => {
    window.__wakeLocks = 0;
    Object.defineProperty(navigator, "wakeLock", { configurable: true, value: { request: async () => { window.__wakeLocks++; return { release: async () => {} }; } } });
  });
  const page = await ctx.newPage();
  const errors = [];
  page.on("pageerror", (e) => errors.push(e.message));
  page.on("dialog", (d) => d.accept());
  /** The page fits: a phone would zoom out if anything were wider than the screen. */
  const fits = (w) => page.evaluate((W) => document.documentElement.clientWidth === W && document.documentElement.scrollWidth <= W, w);
  const settle = () => page.waitForTimeout(1500);

  try {
    // 1. Sign-in page and samples.
    await page.goto(`${BASE}/login`);
    await page.getByTestId("email-submit").waitFor();
    ok(await fits(PHONE.width), "sign-in page fits a phone");
    await signIn(page, BASE, "admin", "/app");
    for (let i = 0; i < 2; i++) {
      await page.getByTestId("sample-add").click();
      await page.locator(`[data-testid=sample-add][data-added='${i + 1}']`).waitFor({ timeout: 10000 });
    }

    // 2. Every page fits phones (portrait, landscape) and tablets; phones get the bottom tab bar.
    const pages = ["/app", "/app/library", "/app/notices", "/app/website", "/app/prayer", "/app/team", "/app/settings", "/app/profile"];
    const bad = [];
    for (const [name, size] of [["phone", PHONE], ["landscape", LAND], ["tablet", TABLET]]) {
      await page.setViewportSize(size);
      for (const p of pages) { await page.goto(BASE + p); await settle(); if (!(await fits(size.width))) bad.push(`${p} (${name})`); }
    }
    ok(bad.length === 0, `no page is wider than the screen on phones or tablets${bad.length ? ": " + bad.join(", ") : ""}`);
    await page.setViewportSize(PHONE);
    await page.goto(`${BASE}/app`); await settle();
    await page.getByTestId("tab-more").waitFor(); // tabs depend on the role, which loads after the page
    const bar = await page.getByTestId("tab-bar").boundingBox();
    ok(bar && bar.y + bar.height <= PHONE.height + 1 && bar.y > PHONE.height - 120 && (await page.getByTestId("tab-bar").innerText()).includes("More"),
      "phones: a labelled tab bar sits at the bottom of the screen");
    await page.getByTestId("tab-more").click();
    await page.getByTestId("more-sheet").getByText("Settings").click();
    await page.waitForURL(/\/app\/settings/);
    ok(true, "with more than five tabs, More opens the rest (Website, Prayer, Team, Settings)");
    await page.goto(`${BASE}/app`); await settle();
    await page.screenshot({ path: `${OUT}/m1-sermons-phone.png` });
    await page.getByTestId("tab-bar").getByText("Notices").click();
    await page.waitForURL(/\/notices/);
    ok(true, "the tab bar navigates");
    await page.setViewportSize(TABLET); await page.goto(`${BASE}/app`); await settle();
    ok(!(await page.getByTestId("tab-bar").isVisible()), "tablets keep the links in the header (no tab bar)");

    // 3. Sermon page on a phone: compact layout.
    await page.setViewportSize(PHONE);
    await page.goto(`${BASE}/app`); await settle();
    const href = (await page.getByRole("link", { name: /Faith in the Storm/ }).first().getAttribute("href")).split("?")[0];
    await page.goto(`${BASE}${href}`);
    await page.locator("[data-layout=compact][data-mode=plan]").waitFor({ timeout: 15000 });
    ok(await fits(PHONE.width), "phone, plan: compact layout, fits the screen");
    ok(await page.getByTestId("mode-start").isVisible() && await page.getByTestId("mode-edit").isVisible(), "plan: Start and Edit are in the header");
    await page.getByTestId("mode-start").click();
    await page.locator("[data-layout=compact][data-mode=live]").waitFor();
    const tools = await page.getByTestId("tools-row").boundingBox();
    ok(tools.height < 80, `tools are one row that scrolls sideways (${Math.round(tools.height)}px tall)`);
    const notes = await page.locator("main").boundingBox();
    ok(notes.height > PHONE.height * 0.45, `the notes get most of the screen (${Math.round(notes.height)}px of ${PHONE.height})`);
    ok(await page.getByTestId("end-sermon").isVisible(), "End sermon is on the screen when there's room (390px)");
    ok(/Welcome/.test(await page.getByTestId("dock-now-label").innerText()) && /Mark 4|మార్కు 4/.test(await page.getByTestId("dock-next-label").innerText()),
      "bottom bar: what's on screen (Welcome) and what NEXT shows (the first verse)");
    ok(await page.evaluate(() => window.__wakeLocks) >= 1, "the screen is kept awake during the live service");
    await page.screenshot({ path: `${OUT}/m2-live-phone.png` });

    await page.getByTestId("dock-next").click();
    await page.getByTestId("dock-now-label").filter({ hasText: /4:35|4:3/ }).waitFor({ timeout: 10000 });
    ok(true, "NEXT shows the verse; the bottom bar names it");
    await page.getByTestId("btn-prayer").click();
    await page.getByTestId("dock-now-label").filter({ hasText: /Prayer|ప్రార్థన/ }).waitFor();
    ok(true, "a tool from the tools row goes on screen (Prayer)");
    await page.getByTestId("btn-prayer").click();
    await page.getByTestId("dock-now").click();
    await page.getByTestId("screens-sheet").waitFor();
    ok(await page.getByTestId("screens-sheet").getByTestId("tab-stream").isVisible() && await page.getByTestId("screens-sheet").getByTestId("tab-presentation").isVisible(),
      "tapping 'on screen' opens Screens · OBS · YouTube from the bottom");
    await page.screenshot({ path: `${OUT}/m3-screens-sheet.png` });
    await page.getByTestId("sheet-close").click();
    await page.getByTestId("indicators").click();
    await page.getByTestId("screens-sheet").waitFor();
    ok(true, "the status lights open the same panel");
    await page.keyboard.press("Escape");

    // 4. Narrow phone: End sermon moves to ⋮. Landscape: still compact, notes usable.
    await page.setViewportSize(NARROW); await settle();
    ok(!(await page.getByTestId("end-sermon").isVisible()) && await page.getByTestId("more-menu").isVisible(), "narrow phone (360px): End sermon moves into ⋮");
    await page.getByTestId("more-menu").click();
    ok(await page.getByTestId("end-sermon-menu").isVisible(), "⋮ → End sermon");
    await page.screenshot({ path: `${OUT}/m4-narrow-menu.png` });
    await page.keyboard.press("Escape");
    await page.setViewportSize(LAND); await settle();
    const lnotes = await page.locator("main").boundingBox();
    ok(await page.locator("[data-layout=compact]").count() === 1 && await fits(LAND.width) && lnotes.height >= 150, `landscape phone: compact layout, notes ${Math.round(lnotes.height)}px tall`);
    await page.screenshot({ path: `${OUT}/m5-live-landscape.png` });

    // 5. Tablet: notes and screens side by side.
    await page.setViewportSize(TABLET); await settle();
    const n = await page.getByTestId("notes").boundingBox();
    const sc = await page.getByTestId("screens").boundingBox();
    ok(await page.locator("[data-layout=wide]").count() === 1 && sc.x > n.x + n.width - 5 && Math.abs(sc.y - n.y) < 80, "tablet: notes and screens side by side");
    await page.screenshot({ path: `${OUT}/m6-live-tablet.png` });

    // 6. End the sermon from the phone.
    await page.setViewportSize(PHONE); await settle();
    await page.getByTestId("end-sermon").click();
    await page.getByTestId("sermon-ended").waitFor();
    ok(await page.getByTestId("back-to-plan").isVisible(), "phone: End sermon → 'Sermon ended' and Back to plan");

    // 7. Edit mode on a phone: actions on their own row, nothing off the screen.
    await page.goto(`${BASE}${href}?mode=edit`);
    await page.locator("[data-mode=edit]").waitFor();
    await settle();
    const saveBtn = await page.getByTestId("save-and-start").boundingBox();
    ok(await fits(PHONE.width) && saveBtn.x + saveBtn.width <= PHONE.width, "phone, edit: fits the screen; Save & Start is fully visible");
    await page.screenshot({ path: `${OUT}/m7-edit-phone.png` });
  } catch (e) {
    console.log("FAIL  " + e.message.split("\n")[0]);
    process.exitCode = 1;
  } finally {
    ok(errors.length === 0, `no page errors ${errors.join(" | ")}`);
    await browser.close().catch(() => {});
    setTimeout(() => process.exit(process.exitCode ?? 0), 300);
  }
})();
