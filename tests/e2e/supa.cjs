// Shared helpers for e2e tests against the real Supabase project, using the
// isolated "E2E Test Church" and its test accounts (e2e-<role>@example.com).
// Fixture: e2e-editor also has a Google identity whose picture is https://lh3.googleusercontent.com/a/e2e-test-photo (served by the tests).
// Env: E2E_PASSWORD (test accounts' password), NODE_USE_ENV_PROXY=1 behind a proxy.
const URL = "https://tzanywoxjelajsxhbycv.supabase.co";
const KEY = "sb_publishable_QHBggFUXahI89WoehEkkeg_zSpKPrm5";

/** Browser launch options: route the browser through the environment's proxy when there is one. */
function browserProxy() {
  const p = process.env.HTTPS_PROXY || process.env.https_proxy;
  return p ? { proxy: { server: p, bypass: "localhost,127.0.0.1" } } : {};
}

async function signIn(page, base, who, next = "/app") {
  await page.goto(`${base}/login?next=${encodeURIComponent(next)}`);
  await page.getByLabel("Email").fill(`e2e-${who}@example.com`);
  await page.getByLabel("Password").fill(process.env.E2E_PASSWORD);
  await page.getByTestId("email-submit").click();
  await page.waitForURL((u) => !u.pathname.startsWith("/login"), { timeout: 20000 });
}

/** Signed-in Supabase client for a test account (for setup/cleanup/assertions). */
async function client(who) {
  const { createClient } = await import("@supabase/supabase-js");
  const c = createClient(URL, KEY, { auth: { persistSession: false } });
  const { error } = await c.auth.signInWithPassword({ email: `e2e-${who}@example.com`, password: process.env.E2E_PASSWORD });
  if (error) throw new Error(`sign in ${who}: ${error.message}`);
  return c;
}

/** Empty the test church's sermon data (as its admin) so each run starts clean. */
async function resetTestChurch() {
  const c = await client("admin");
  const { data: church } = await c.from("churches").select("id").eq("slug", "e2e-test-church").single();
  for (const t of ["sermons", "sermon_media", "notices", "sermon_sessions"]) await c.from(t).delete().eq("church_id", church.id);
  await c.from("sermon_settings").upsert({ church_id: church.id, data: {} }); // settings have no delete (admin edits only)
  await c.from("invitations").delete().eq("church_id", church.id);
  await c.from("church_youtube").delete().eq("church_id", church.id);
  await c.from("prayer_requests").delete().eq("church_id", church.id);
  return { c, churchId: church.id };
}
/** The test church and its admin client, without resetting anything. */
resetTestChurch.state = async () => {
  const c = await client("admin");
  const { data: church } = await c.from("churches").select("id").eq("slug", "e2e-test-church").single();
  return { c, churchId: church.id };
};

module.exports = { URL, KEY, browserProxy, signIn, client, resetTestChurch };
