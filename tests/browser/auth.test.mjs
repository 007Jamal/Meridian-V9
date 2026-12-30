import { before, after, test } from "node:test";
import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import { chromium } from "playwright";

const port = 3100;
const origin = `http://127.0.0.1:${port}`;
let server;
let browser;

before(async () => {
  server = spawn(process.execPath, ["node_modules/next/dist/bin/next", "start", "--hostname", "127.0.0.1", "--port", String(port)], {
    env: { ...process.env, NEXT_TELEMETRY_DISABLED: "1", APP_ORIGIN: origin }, stdio: ["ignore", "pipe", "pipe"],
  });
  server.stderr.resume();
  await new Promise((resolve, reject) => {
    const timer = setTimeout(() => reject(new Error("Test server did not become ready. Build the application first.")), 30000);
    server.once("error", error => { clearTimeout(timer); reject(error); });
    server.once("exit", () => { clearTimeout(timer); reject(new Error("Test server exited before readiness. Check that port 3100 is free.")); });
    server.stdout.on("data", chunk => {
      if (chunk.toString().includes("Ready in")) { clearTimeout(timer); resolve(); }
    });
  });
  browser = await chromium.launch({ headless: true, ...(process.env.CHROMIUM_PATH ? { executablePath: process.env.CHROMIUM_PATH } : {}) });
});

after(async () => {
  await browser?.close();
  if (server && server.exitCode === null) {
    await new Promise(resolve => {
      const timer = setTimeout(() => { server.kill("SIGKILL"); resolve(); }, 5000);
      server.once("exit", () => { clearTimeout(timer); resolve(); });
      server.kill("SIGTERM");
    });
  }
});

async function pageForTest(t) {
  const context = await browser.newContext();
  t.after(() => context.close());
  // Offline UI contracts. Every non-local request is blocked unless a test
  // explicitly supplies a provider response. No real auth emails or mutations.
  await context.route("**/*", route => new URL(route.request().url()).origin === origin ? route.continue() : route.abort("blockedbyclient"));
  await context.route("**/auth/v1/settings", route => route.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify({ external: { email: true, google: true } }) }));
  const page = await context.newPage();
  page.setDefaultTimeout(20000);
  return page;
}

test("magic link form preserves a safe requested workspace", async t => {
  const page = await pageForTest(t);
  let payload;
  let callback;
  await page.route("**/auth/v1/otp*", async route => {
    payload = route.request().postDataJSON();
    callback = new URL(route.request().url()).searchParams.get("redirect_to");
    await route.fulfill({ status: 200, contentType: "application/json", body: "{}" });
  });
  await page.goto(`${origin}/login?next=${encodeURIComponent("/portal/documents")}`);
  await page.getByLabel("Email address", { exact: true }).fill("offline-test@example.invalid");
  await page.getByRole("button", { name: "Send sign-in link", exact: true }).click();
  await page.getByRole("status").filter({ hasText: "inbox" }).waitFor();
  assert.equal(payload.email, "offline-test@example.invalid");
  assert.equal(new URL(callback).pathname, "/auth/callback");
  assert.equal(new URL(callback).search, "");
  const saved = (await page.context().cookies()).find(cookie => cookie.name === "meridian_auth_next");
  assert.equal(decodeURIComponent(saved.value), "/portal/documents");
});

test("password sign-in calls the mocked provider and shows a generic failure", async t => {
  const page = await pageForTest(t);
  let payload;
  await page.route("**/auth/v1/token*", async route => {
    payload = route.request().postDataJSON();
    await route.fulfill({ status: 400, contentType: "application/json", body: JSON.stringify({ error: "invalid_grant", error_description: "Invalid login credentials" }) });
  });
  await page.goto(`${origin}/login`);
  await page.getByRole("button", { name: "Password", exact: true }).click();
  await page.getByLabel("Email address", { exact: true }).fill("offline-test@example.invalid");
  await page.getByLabel("Password", { exact: true }).fill("Offline-test-password");
  await page.getByRole("button", { name: "Sign in", exact: true }).click();
  await page.getByRole("alert").filter({ hasText: "could not be verified" }).waitFor();
  assert.equal(payload.email, "offline-test@example.invalid");
  assert.equal(payload.password, "Offline-test-password");
});

test("Google starts OAuth with an internal callback and rejects an external next URL", async t => {
  const page = await pageForTest(t);
  let authorization;
  await page.route("**/auth/v1/authorize*", async route => {
    authorization = new URL(route.request().url());
    await route.fulfill({ status: 200, contentType: "text/html", body: "<p>Offline OAuth response</p>" });
  });
  await page.goto(`${origin}/login?next=${encodeURIComponent("https://other.example/")}`);
  await Promise.all([
    page.waitForURL("**/auth/v1/authorize*"),
    page.getByRole("button", { name: "Continue with Google", exact: true }).click(),
  ]);
  assert.equal(authorization.searchParams.get("provider"), "google");
  const callback = new URL(authorization.searchParams.get("redirect_to"));
  assert.equal(callback.origin, origin);
  assert.equal(callback.pathname, "/auth/callback");
  assert.equal(callback.searchParams.has("next"), false);
});

test("a disabled Google provider is hidden while email sign-in remains available", async t => {
  const page = await pageForTest(t);
  await page.route("**/auth/v1/settings", route => route.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify({ external: { email: true, google: false } }) }));
  await page.goto(`${origin}/login`);
  await page.waitForLoadState("networkidle");
  assert.equal(await page.getByRole("button", { name: "Continue with Google", exact: true }).count(), 0);
  await page.getByRole("button", { name: "Send sign-in link", exact: true }).waitFor();
});

test("recovery form requests a link back to password setup", async t => {
  const page = await pageForTest(t);
  let payload;
  let callback;
  await page.route("**/auth/v1/recover*", async route => {
    payload = route.request().postDataJSON();
    callback = new URL(route.request().url()).searchParams.get("redirect_to");
    await route.fulfill({ status: 200, contentType: "application/json", body: "{}" });
  });
  await page.goto(`${origin}/forgot-password`);
  await page.getByLabel("Email address", { exact: true }).fill("offline-test@example.invalid");
  await page.getByRole("button", { name: "Request reset link", exact: true }).click();
  await page.getByRole("status").filter({ hasText: "If an account exists" }).waitFor();
  assert.equal(payload.email, "offline-test@example.invalid");
  assert.equal(new URL(callback).pathname, "/auth/callback");
  assert.equal(new URL(callback).search, "");
  const saved = (await page.context().cookies()).find(cookie => cookie.name === "meridian_auth_next");
  assert.equal(decodeURIComponent(saved.value), "/reset-password");
});

test("invitation verification requires an explicit click and reports expired links", async t => {
  const page = await pageForTest(t);
  let requests = 0;
  let payload;
  await page.route("**/auth/v1/verify*", async route => {
    requests++;
    payload = route.request().postDataJSON();
    await route.fulfill({ status: 403, contentType: "application/json", body: JSON.stringify({ code: "otp_expired", msg: "Token has expired" }) });
  });
  await page.goto(`${origin}/invite/offline-invitation-token`);
  const accept = page.getByRole("button", { name: "Accept invitation", exact: true });
  await accept.waitFor();
  assert.equal(requests, 0);
  await accept.click();
  await page.getByRole("alert").filter({ hasText: "has expired" }).waitFor();
  assert.equal(requests, 1);
  assert.equal(payload.type, "invite");
  assert.equal(payload.token_hash, "offline-invitation-token");
});

test("password setup requires a verified session", async t => {
  const page = await pageForTest(t);
  await page.goto(`${origin}/reset-password`);
  await page.getByRole("alert").filter({ hasText: "expired" }).waitFor();
  assert.equal(await page.getByRole("button", { name: "Save password", exact: true }).count(), 0);
  await page.getByRole("link", { name: "Request a new link", exact: true }).waitFor();
});

test("account redirects stay local and private routes carry indexing protections", async () => {
  for (const path of ["/forgot-password", "/reset-password", "/invite/offline-invitation-token"]) {
    const response = await fetch(`${origin}${path}`, { redirect: "manual" });
    assert.equal(response.status, 200);
    assert.match(response.headers.get("x-robots-tag"), /noindex/);
    assert.equal(response.headers.get("referrer-policy"), "no-referrer");
  }
  for (const path of ["/auth/complete?next=//other.example", "/auth/callback?next=//other.example"]) {
    const response = await fetch(`${origin}${path}`, { redirect: "manual" });
    assert.equal(response.status, 307);
    const target = new URL(response.headers.get("location"));
    assert.equal(target.origin, origin);
    assert.equal(target.pathname, "/login");
    assert.match(response.headers.get("cache-control"), /no-store/);
  }
});

test("commercial review routes and response APIs require a signed-in account", async t => {
  const page = await pageForTest(t);
  for (const path of ["/portal/proposals", "/portal/agreements", "/portal/proposals/00000000-0000-4000-8000-000000000200", "/portal/enquiries", "/portal/enquiries/new", "/portal/organizations", "/portal/support", "/portal/support/new", "/portal/projects/00000000-0000-4000-8000-000000000960/review", "/portal/profile/edit", "/portal/profile/preferences", "/portal/bookings/new", "/portal/bookings/00000000-0000-4000-8000-000000001500", "/portal/documents/00000000-0000-4000-8000-000000001400", "/portal/messages", "/portal/messages/00000000-0000-4000-8000-000000001700", "/portal/notifications", "/portal/notifications/00000000-0000-4000-8000-000000001800"]) {
    await page.goto(`${origin}${path}`);
    await page.waitForURL("**/login?**");
    assert.equal(new URL(page.url()).pathname, "/login");
  }
  const preview = await fetch(`${origin}/api/client/commercial?kind=proposal&id=00000000-0000-4000-8000-000000000200`);
  assert.equal(preview.status, 401);
  const response = await fetch(`${origin}/api/client/commercial`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ action: "accept_proposal", id: "00000000-0000-4000-8000-000000000200", version: "a".repeat(64), accept: true }) });
  assert.equal(response.status, 401);
  const malformed = await fetch(`${origin}/api/client/commercial`, { method: "POST", headers: { "Content-Type": "application/json" }, body: "[" });
  assert.equal(malformed.status, 401);
  for (const path of ["/portal/payments/invoice/00000000-0000-4000-8000-000000000850", "/portal/referrals/00000000-0000-4000-8000-000000002800", "/portal/meetings/00000000-0000-4000-8000-000000002700"]) {
    await page.goto(`${origin}${path}`); await page.waitForURL("**/login?**");
  }
  assert.equal((await fetch(`${origin}/api/client/payment-status?reference=offline-ok`)).status, 401);
  for(const path of ["/admin/people/00000000-0000-4000-8000-000000000003","/admin/hr/contractors/00000000-0000-4000-8000-000000003400","/admin/resources/new","/admin/resources/00000000-0000-4000-8000-000000003500","/admin/communications","/admin/communications/channels/00000000-0000-4000-8000-000000003800"]){await page.goto(`${origin}${path}`);await page.waitForURL("**/login?**");}
});

test("Admin workspaces and draft APIs reject signed-out requests", async () => {
  for (const path of ["/admin/proposals", "/admin/proposals/new", "/admin/proposals/00000000-0000-4000-8000-000000000200", "/admin/commercial", "/admin/agreements", "/admin/agreements/new", "/admin/activations", "/admin/activations/review", "/admin/projects/00000000-0000-4000-8000-000000000950"]) {
    const response = await fetch(`${origin}${path}`, { redirect: "manual" });
    if (response.status === 307) assert.equal(new URL(response.headers.get("location"), origin).pathname, "/login");
    else {
      assert.equal(response.status, 200);
      assert.match(await response.text(), /NEXT_REDIRECT;replace;\/login/);
    }
  }
  for (const method of ["GET", "POST", "PATCH"]) {
    const response = await fetch(`${origin}/api/admin/proposals?lookup=client`, { method, ...(method === "GET" ? {} : { headers: { "Content-Type": "application/json" }, body: "{}" }) });
    assert.equal(response.status, 401);
  }
});
