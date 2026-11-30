// End-to-end test of YouTube + OBS streaming against local mocks.
// Starts its own `next start` (port 3101) with the Google endpoints pointed at the mocks.
// Usage: npm run build && E2E_PASSWORD='<admin password>' npm run test:e2e:stream [screenshot-dir]
const { spawn } = require("node:child_process");
const path = require("node:path");
const fs = require("node:fs");
const { chromium } = require("playwright");
const { startMocks } = require("./mocks.cjs");
const { browserProxy, client, resetTestChurch, signIn } = require("./supa.cjs");

const PORT = 3101;
const BASE = `http://localhost:${PORT}`;
const OUT = process.argv[2] || path.join(__dirname, "screenshots");
fs.mkdirSync(OUT, { recursive: true });
const ok = (cond, msg) => { console.log(`${cond ? "PASS" : "FAIL"}  ${msg}`); if (!cond) process.exitCode = 1; };
const wait = (ms) => new Promise((r) => setTimeout(r, ms));

(async () => {
  const PASS = process.env.E2E_PASSWORD;
  if (!PASS) throw new Error("Set E2E_PASSWORD (e2e test accounts)");
  const mocks = startMocks();
  const server = spawn("npx", ["next", "start", "-p", String(PORT)], {
    cwd: path.join(__dirname, "../.."),
    env: {
      ...process.env,
      // Reach Supabase through the environment's proxy (if any), but the local mocks directly.
      NODE_USE_ENV_PROXY: process.env.HTTPS_PROXY ? "1" : process.env.NODE_USE_ENV_PROXY,
      NO_PROXY: ["localhost", "127.0.0.1", process.env.NO_PROXY].filter(Boolean).join(","),
      GOOGLE_CLIENT_ID: "test-client",
      GOOGLE_CLIENT_SECRET: "test-secret",
      GOOGLE_OAUTH_BASE: "http://localhost:3201/auth",
      GOOGLE_TOKEN_URL: "http://localhost:3201/token",
      GOOGLE_REVOKE_URL: "http://localhost:3201/revoke",
      YOUTUBE_API_BASE: "http://localhost:3201/youtube/v3",
    },
    stdio: ["ignore", "pipe", "pipe"],
    detached: true, // own process group, so cleanup also stops next-server
  });
  let serverLog = "";
  server.stdout.on("data", (d) => (serverLog += d));
  server.stderr.on("data", (d) => (serverLog += d));
  for (let i = 0; i < 60; i++) {
    try { if ((await fetch(`${BASE}/login`)).ok) break; } catch { /* starting */ }
    await wait(500);
  }

  const browser = await chromium.launch({ ...browserProxy() });
  const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 } });
  const page = await ctx.newPage();
  const errors = [];
  page.on("pageerror", (e) => errors.push(e.message));
  try {
    // Sign in (test church admin) — the test church starts empty
    await resetTestChurch();
    await signIn(page, BASE, "admin", "/settings");
    await page.waitForURL(/\/settings/);

    // 1. Connect YouTube (mock Google sign-in)
    await page.getByTestId("youtube-connect").click();
    await page.getByTestId("youtube-channel").waitFor({ timeout: 10000 });
    ok((await page.getByTestId("youtube-channel").innerText()) === "Divine Church Test", "YouTube channel connects via Google sign-in");
    ok(/connected/i.test(await page.getByTestId("youtube-card").innerText()), "settings confirms the connection");
    await page.waitForTimeout(500);
    await page.reload();
    await page.locator("#ytUrl").waitFor();
    ok((await page.locator("#ytUrl").inputValue()) === "https://www.youtube.com/@divinetest", "channel link auto-filled for the welcome-screen QR code");
    const { c: adminApi, churchId } = await resetTestChurch.state();
    const { data: ytRow } = await adminApi.from("church_youtube").select("sealed, channel").eq("church_id", churchId).single();
    ok(ytRow && !ytRow.sealed.includes("rt-1") && ytRow.channel.title === "Divine Church Test", "the connection is saved for the church, with the Google token encrypted");
    ok(!(await ctx.cookies()).some((c) => c.name === "cm_youtube"), "no YouTube token kept in this browser");

    // 1b. The connection is shared: an Operator on another device uses it, but can't change it; a Viewer can't use it.
    {
      const opCtx = await browser.newContext({ viewport: { width: 1280, height: 860 } });
      const op = await opCtx.newPage();
      op.on("pageerror", (e) => errors.push(e.message));
      await signIn(op, BASE, "operator", "/settings");
      await op.getByTestId("youtube-channel").waitFor({ timeout: 15000 });
      ok((await op.getByTestId("youtube-channel").innerText()) === "Divine Church Test" && await op.getByTestId("youtube-shared").count() === 1, "Operator sees the church's channel, connected for the whole team");
      ok(await op.getByTestId("youtube-disconnect").count() === 0 && await op.getByTestId("youtube-connect").count() === 0, "Operator can't connect or disconnect it");
      const r = await op.evaluate(async () => (await fetch("/api/youtube/disconnect", { method: "POST" })).status);
      ok(r === 403, "the server refuses a disconnect from an Operator");
      await op.getByTestId("help-youtube").click();
      await op.getByTestId("help-dialog").waitFor();
      ok(/Admin connects the channel once/.test(await op.getByTestId("help-dialog").innerText()), "YouTube help is written for the Operator's role");
      ok(!/\.md\b|docs\//i.test(await op.getByTestId("help-dialog").innerText()) && /Ask your Admin/.test(await op.getByTestId("help-dialog").innerText()), "Operator's help: no developer docs; \"Not available yet\" says to ask the Admin");
      await op.screenshot({ path: `${OUT}/s0-help-youtube-operator.png` });
      await op.keyboard.press("Escape");
      await op.getByTestId("help-obs").click();
      ok(await op.getByTestId("help-dialog").getByTestId("help-step").count() >= 6, "OBS help has step-by-step instructions");
      await opCtx.close();
      const viewer = await client("viewer");
      const { data: hidden } = await viewer.from("church_youtube").select("church_id").eq("church_id", churchId);
      ok(hidden.length === 0, "Viewers can't read the church's YouTube connection");
    }
    await page.getByTestId("help-youtube").click();
    ok(/You do this once, as the Admin/.test(await page.getByTestId("help-dialog").innerText()), "YouTube help for the Admin explains connecting the channel");
    await page.screenshot({ path: `${OUT}/s0-help-youtube-admin.png` });
    const noDocs = (txt) => !/\.md\b|docs\//i.test(txt);
    ok(noDocs(await page.getByTestId("help-dialog").innerText()), "YouTube help doesn't send people to developer docs");
    await page.getByTestId("help-open-google").first().click();
    const g = await page.getByTestId("help-dialog").innerText();
    ok(/One-time Google setup/.test(g) && g.includes(`${BASE}/api/youtube/callback`) && noDocs(g), "\"Not available yet\" opens the Google setup steps in the popup, with this app's own callback address");
    await page.screenshot({ path: `${OUT}/s0-help-google.png` });
    await page.getByTestId("help-back").click();
    ok(/You do this once, as the Admin/.test(await page.getByTestId("help-dialog").innerText()), "Back returns to the YouTube guide");
    await page.keyboard.press("Escape");
    await page.getByTestId("help-obs").click();
    ok(noDocs(await page.getByTestId("help-dialog").innerText()), "OBS help doesn't send people to developer docs");
    await page.keyboard.press("Escape");

    // 2. Permanent stream key
    await page.getByTestId("youtube-key").click();
    await page.getByTestId("ingest-server").waitFor();
    ok((await page.getByTestId("ingest-server").innerText()).startsWith("rtmps://"), "permanent stream key + server shown (key masked)");
    ok(!(await page.getByTestId("ingest-key").innerText()).includes("test-stream-key"), "stream key is masked by default");

    // 3. OBS on this computer
    await page.getByLabel("OBS address").fill("ws://127.0.0.1:3202");
    await page.getByTestId("obs-test").click();
    await page.getByTestId("obs-status").getByText(/Connected — 3 scenes, 2 audio inputs/).waitFor({ timeout: 8000 });
    ok(true, "OBS connects; scenes and audio inputs detected");
    await page.getByTestId("obs-send-key").click();
    await page.getByText(/YouTube key loaded into OBS/).waitFor({ timeout: 8000 });
    ok(mocks.state.obsStreamSettings?.key === "test-stream-key-1234", "YouTube key pushed into OBS stream settings");
    // Like the Mac's first-run OBS setup: canvas = screen size. Changed to 1920×1080 afterwards.
    mocks.state.video = { baseWidth: 2880, baseHeight: 1894 };
    await page.getByTestId("obs-add-presentation").click();
    await page.getByTestId("obs-add-result").getByText(/Added scene “Presentation”.*Pulpit camera/).waitFor({ timeout: 8000 });
    const browserSrc = mocks.state.obsInputs.find((i) => i.inputKind === "browser_source");
    ok(browserSrc && browserSrc.inputSettings.url.startsWith(`${BASE}/obs-screen#`) && browserSrc.inputSettings.width === 2880, "Add presentation to OBS creates a Browser Source the size of the OBS canvas");
    mocks.state.video = { baseWidth: 1920, baseHeight: 1080 };
    // …and the camera ends up smaller than the frame (as seen on the Mac): 1280×720 in the middle.
    const camItem = mocks.state.obsScenes.Presentation.find((i) => i.sourceName === "Pulpit camera");
    mocks.state.transforms[camItem.sceneItemId] = { boundsType: "OBS_BOUNDS_NONE", width: 1280, height: 720, positionX: 120, positionY: 70 };
    ok(JSON.stringify(mocks.state.obsScenes.Presentation?.map((i) => i.sourceName)) === JSON.stringify(["Pulpit camera", "Church Presentation"]), "new Presentation scene: camera underneath, presentation on top");
    await page.screenshot({ path: `${OUT}/s1-settings-streaming.png`, fullPage: true });

    // 4. Schedule a broadcast from the sermon editor
    await page.goto(`${BASE}/`);
    await page.getByRole("button", { name: /sample sermon/i }).click();
    await page.getByRole("link", { name: /Faith in the Storm/ }).first().click();
    await page.getByTestId("mode-edit").click();
    await page.getByTestId("create-broadcast").click();
    await page.getByTestId("broadcast-link").waitFor({ timeout: 8000 });
    ok(mocks.state.broadcast?.snippet.title.includes("Faith in the Storm | Divine Church"), "broadcast created with the sermon title");
    ok(/Mark 4:35-38/.test(mocks.state.description) && /Manikonda/.test(mocks.state.description), "broadcast description has verses and church details");
    await page.waitForTimeout(900);

    // 5. Console: OBS auto-connects, scenes + mics
    await page.getByRole("button", { name: /Save & Start now/ }).click();
    await page.getByTestId("end-sermon").waitFor();
    const panel = page.getByTestId("stream-panel");
    await panel.getByTestId("obs-scene").first().waitFor({ timeout: 10000 });
    ok(await panel.getByTestId("obs-scene").count() === 4, "console shows OBS scenes as buttons");

    // After the canvas change, opening the console re-fits the presentation and the camera to 1920×1080.
    const items = () => mocks.state.obsScenes.Presentation.map((i) => ({ name: i.sourceName, ...mocks.state.transforms[i.sceneItemId] }));
    for (let i = 0; i < 20 && items().some((t) => t.boundsWidth !== 1920); i++) await wait(250);
    ok(items().every((t) => t.boundsWidth === 1920 && t.boundsHeight === 1080 && !t.positionX && !t.positionY) && browserSrc.inputSettings.width === 1920, "after an OBS canvas change, the console re-fits the presentation and camera to the new frame");
    ok(items().find((t) => t.name === "Pulpit camera").boundsType === "OBS_BOUNDS_SCALE_OUTER", "camera in the Presentation scene fills the whole frame (no black border around it)");

    // Before OBS has loaded the page: console says so, and Diagnose asks OBS what the source is doing.
    await panel.getByTestId("presentation-diagnose").click();
    const diag = panel.getByTestId("presentation-diagnosis");
    await diag.waitFor({ timeout: 8000 });
    const diagText = await diag.innerText();
    ok(/OBS 31\.0\.0/.test(diagText) && /Address is correct/.test(diagText) && /Fills the frame exactly/.test(diagText) && /Camera “Pulpit camera” fills the frame/.test(diagText) && /On top of the camera/.test(diagText) && /pw=•••|#ws=/.test(diagText) && !diagText.includes(PASS), "Diagnose reports the presentation source's state from OBS (password hidden)");

    // OBS's own browser: no login cookie, loads the Browser Source address.
    const obsCtx = await browser.newContext({ viewport: { width: 960, height: 540 } });
    const obsPage = await obsCtx.newPage();
    obsPage.on("pageerror", (e) => errors.push(`obs-screen: ${e.message}`));
    await obsPage.goto(browserSrc.inputSettings.url);
    await obsPage.locator("[data-testid=obs-screen][data-ready]").waitFor({ timeout: 10000 });
    ok(true, "presentation inside OBS opens without a login and receives the screen from the console");
    const obsSaved = () => obsPage.evaluate(() => JSON.parse(localStorage.getItem("obs-screen:last") || "{}"));
    for (let i = 0; i < 20 && !(await obsSaved()).brand; i++) await wait(250);
    ok((await obsSaved()).brand?.name, "console sends the church profile (logo, name) to OBS");
    await panel.getByTestId("presentation-status").getByText(/Presentation in OBS, but the stream shows/).waitFor({ timeout: 10000 });
    ok(mocks.state.reloads >= 1, "console checks the presentation in OBS (reloads it) and sees it answering");
    await panel.getByTestId("presentation-show").click();
    await panel.getByTestId("presentation-status").getByText(/on the stream/).waitFor({ timeout: 5000 });
    ok(mocks.state.scene === "Presentation", "“Show it” switches OBS to the Presentation scene");
    await panel.getByTestId("obs-scene").filter({ hasText: "Pulpit cam" }).click();
    await panel.getByTestId("obs-scene").filter({ hasText: "Wide cam" }).click();
    await wait(400);
    ok(mocks.state.scene === "Wide cam", "switching camera scene from the console changes OBS");
    await panel.getByRole("button", { name: "Mute Pulpit mic" }).click();
    await wait(400);
    ok(mocks.state.muted["Pulpit mic"] === true, "muting a mic from the console mutes it in OBS");
    await wait(300);
    ok(await panel.getByTestId("obs-audio").count() === 2, "console lists mics with level meters");
    await panel.getByTestId("obs-preview").locator("img").waitFor({ timeout: 8000 });
    ok(true, "console shows what OBS is sending to YouTube");
    await panel.getByTestId("obs-black-warning").waitFor({ timeout: 8000 });
    ok(true, "console warns when OBS is sending a black picture");

    // 6. One stream button: Start OBS (not public yet) → Go live on YouTube
    const streamBtn = page.getByTestId("stream-button");
    ok(/Start OBS/.test(await streamBtn.innerText()), "stream button starts as 'Start OBS'");
    await streamBtn.click();
    for (let i = 0; i < 40 && !mocks.state.obsStreaming; i++) await wait(250);
    await streamBtn.filter({ hasText: /Go live/ }).waitFor({ timeout: 10000 });
    ok(mocks.state.obsStreaming && mocks.state.broadcast.status.lifeCycleStatus !== "live" && (await page.getByTestId("ind-obs").getAttribute("data-state")) === "on",
      "Start OBS: OBS streams (indicator on) but the YouTube broadcast isn't public yet");
    await streamBtn.click();
    await page.locator("[data-testid=ind-youtube][data-state=live]").waitFor({ timeout: 30000 });
    ok(mocks.state.broadcast.status.lifeCycleStatus === "live", "Go live on YouTube takes the broadcast live (YouTube indicator LIVE)");
    await page.getByTestId("ind-youtube").getByText(/7/).waitFor({ timeout: 15000 });
    ok(true, "live viewer count shown in the title bar");
    await page.screenshot({ path: `${OUT}/s2-console-live.png` });

    // Show things on screen so there is something to make chapters from.
    await page.getByTestId("console-verse").nth(0).click();
    let obsState = {};
    for (let i = 0; i < 20 && obsState.state?.scene.kind !== "verse"; i++) { await wait(250); obsState = await obsSaved(); }
    const firstWords = (obsState.state?.scene.verses?.[0]?.primary || "").slice(0, 12);
    ok(firstWords && (await obsPage.getByTestId("obs-screen").innerText()).includes(firstWords), "verse shown in the console appears in OBS");
    await obsPage.screenshot({ path: `${OUT}/s3-obs-screen-verse.png` });
    await wait(11000);
    // Camera: OBS's own camera sits underneath, so the presentation must be see-through there.
    await page.locator("body").press("c");
    await obsPage.locator("[data-camera=transparent]").waitFor({ timeout: 5000 });
    const bg = await obsPage.evaluate(() => [getComputedStyle(document.body).backgroundColor, getComputedStyle(document.querySelector("[data-camera]")).backgroundColor]);
    ok(bg.every((c) => c === "rgba(0, 0, 0, 0)"), "camera scene is transparent in OBS (OBS camera shows through)");
    await page.getByTestId("console-verse").nth(1).click();
    await obsPage.locator("[data-camera=transparent]").getByText(/\S/).first().waitFor({ timeout: 5000 });
    await obsPage.screenshot({ path: `${OUT}/s4-obs-screen-verse-over-camera.png`, omitBackground: true });
    ok(true, "verse over camera: lower third on a transparent background");
    await wait(11000);
    await page.getByTestId("btn-prayer").click();
    await wait(1500);

    // 7. End sermon first (thank-you board), then the button becomes "End live" with a 5-minute countdown
    page.once("dialog", (d) => d.accept());
    await page.getByTestId("end-sermon").click();
    await page.getByTestId("auto-end").waitFor({ timeout: 5000 });
    ok(/End live/.test(await streamBtn.innerText()) && /[45]:\d\d/.test(await page.getByTestId("auto-end").innerText()), "after End sermon: 'End live' with a 5-minute auto-end countdown");
    ok(mocks.state.broadcast.status.lifeCycleStatus === "live", "the stream stays live on the thank-you board until then");
    await streamBtn.click();
    for (let i = 0; i < 40 && (mocks.state.broadcast.status.lifeCycleStatus !== "complete" || mocks.state.obsStreaming); i++) await wait(500);
    ok(mocks.state.broadcast.status.lifeCycleStatus === "complete" && !mocks.state.obsStreaming, "End live completes the broadcast and stops OBS");
    const chapters = mocks.state.description.split("— Chapters · అధ్యాయాలు —")[1] || "";
    ok(/0:00 Welcome/.test(chapters) && chapters.trim().split("\n").length >= 3, "chapters added to the YouTube description from what was shown");
    console.log(chapters.trim().split("\n").slice(0, 5).map((l) => `      ${l}`).join("\n"));

    // 8. Go live again after the broadcast ended: an ended broadcast can't restart,
    //    so the console must create a fresh one instead of waiting on the old one.
    const firstId = mocks.state.broadcast.id;
    await page.getByTestId("back-to-plan").click();
    await page.getByTestId("mode-start").click();
    await streamBtn.filter({ hasText: /Start OBS/ }).click();
    await streamBtn.filter({ hasText: /Go live/ }).click({ timeout: 15000 });
    await page.locator("[data-testid=ind-youtube][data-state=live]").waitFor({ timeout: 30000 });
    ok(mocks.state.broadcast.id !== firstId && mocks.state.broadcast.status.lifeCycleStatus === "live", "a new session after an ended stream creates a new broadcast and goes live");
    page.once("dialog", (d) => d.accept());
    await streamBtn.filter({ hasText: /End live/ }).click();
    for (let i = 0; i < 40 && mocks.state.broadcast.status.lifeCycleStatus !== "complete"; i++) await wait(500);
    ok(mocks.state.broadcast.status.lifeCycleStatus === "complete", "End live (before the sermon ends) asks, then ends the broadcast");
  } catch (e) {
    console.log("FAIL  " + e.message.split("\n")[0]);
    process.exitCode = 1;
    await page.screenshot({ path: `${OUT}/s-error.png` }).catch(() => {});
    if (process.env.DEBUG) console.log(serverLog.slice(-3000));
  } finally {
    ok(errors.length === 0, `no page errors ${errors.join(" | ")}`);
    await browser.close().catch(() => {});
    try { process.kill(-server.pid, "SIGTERM"); } catch { server.kill(); }
    mocks.close();
    setTimeout(() => process.exit(process.exitCode ?? 0), 500);
  }
})();
