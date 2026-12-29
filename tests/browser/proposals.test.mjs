import { before, after, test } from "node:test";
import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import { mkdir } from "node:fs/promises";
import { join } from "node:path";
import { chromium } from "playwright";

const origin = "http://127.0.0.1:3101";
const screenshotDirectory = join(process.cwd(), ".test-artifacts");
let server, browser;
before(async () => {
  await mkdir(screenshotDirectory, { recursive: true });
  server = spawn(process.execPath, ["--import", "./tests/browser/proposal-provider.mjs", "node_modules/next/dist/bin/next", "start", "--hostname", "127.0.0.1", "--port", "3101"], {
    env: { ...process.env, NEXT_TELEMETRY_DISABLED: "1", APP_ORIGIN: origin, MERIDIAN_OFFLINE_PROVIDER: "1", NOTIFICATION_DISPATCH_SECRET: "offline-dispatch-secret", RESEND_API_KEY: "offline-resend-key", RESEND_FROM_EMAIL: "Meridian <mail@example.invalid>" }, stdio: ["ignore", "pipe", "pipe"],
  });
  server.stderr.resume();
  await new Promise((resolve, reject) => {
    const timer = setTimeout(() => reject(new Error("Offline proposal server did not become ready")), 30000);
    server.once("error", error => { clearTimeout(timer); reject(error); });
    server.once("exit", () => { clearTimeout(timer); reject(new Error("Offline proposal server exited")); });
    server.stdout.on("data", data => { if (data.toString().includes("Ready in")) { clearTimeout(timer); resolve(); } });
  });
  browser = await chromium.launch({ headless: true, ...(process.env.CHROMIUM_PATH ? { executablePath: process.env.CHROMIUM_PATH } : {}) });
});
after(async () => {
  await browser?.close();
  if (server && server.exitCode === null) await new Promise(resolve => {
    const timer = setTimeout(() => { server.kill("SIGKILL"); resolve(); }, 5000);
    server.once("exit", () => { clearTimeout(timer); resolve(); }); server.kill("SIGTERM");
  });
});
async function authenticatedPage(t, id = "00000000-0000-4000-8000-000000000001") {
  const context = await browser.newContext();
  t.after(() => context.close());
  await context.route("**/*", route => new URL(route.request().url()).origin === origin ? route.continue() : route.abort("blockedbyclient"));
  const expires = Math.floor(Date.now() / 1000) + 3600;
  const encode = value => Buffer.from(JSON.stringify(value)).toString("base64url");
  const token = `${encode({ alg: "HS256", typ: "JWT" })}.${encode({ sub: id, role: "authenticated", aud: "authenticated", exp: expires, iat: expires - 3600 })}.b2ZmbGluZQ`;
  const session = { access_token: token, refresh_token: "offline-refresh", expires_at: expires, expires_in: 3600, token_type: "bearer", user: { id, email: "founder@example.invalid", app_metadata: {}, user_metadata: {} } };
  const ref = new URL(process.env.NEXT_PUBLIC_SUPABASE_URL).hostname.split(".")[0];
  await context.addCookies([{ name: `sb-${ref}-auth-token`, value: `base64-${encode(session)}`, url: origin, httpOnly: false, sameSite: "Lax" }]);
  const page = await context.newPage(); page.setDefaultTimeout(20000);
  return page;
}

test("public sitemap keeps canonical static routes when content reads fail", async t => {
  const page = await authenticatedPage(t);
  const response = await page.request.get(`${origin}/sitemap.xml`);
  assert.equal(response.status(), 200);
  const xml = await response.text();
  assert.match(xml, /https:\/\/www\.meridiansolutions\.agency\//);
  assert.match(xml, /https:\/\/www\.meridiansolutions\.agency\/about/);
  assert.match(xml, /https:\/\/www\.meridiansolutions\.agency\/blog<\/loc>/);
  assert.match(xml, /https:\/\/www\.meridiansolutions\.agency\/portfolio<\/loc>/);
  assert.equal(xml.includes("/blog/offline-blog-post"), false);
  assert.equal(xml.includes("/portfolio/offline-project"), false);
  assert.equal(xml.includes("/admin"), false);
});

test("contact wizard validates name and email before leaving the details step", async t => {
  const page = await authenticatedPage(t);
  const writes = [];
  page.on("request", request => {
    if (["POST", "PUT", "PATCH", "DELETE"].includes(request.method())) writes.push(request.url());
  });
  await page.goto(`${origin}/contact`);
  await page.getByText("Step 1 of 4: Your details", { exact: true }).waitFor();
  await page.getByRole("button", { name: "Next", exact: true }).click();
  await page.getByRole("alert").filter({ hasText: "Enter your name to continue" }).waitFor();
  await page.getByRole("textbox", { name: "Name", exact: true }).fill("Amina Yusuf");
  await page.getByRole("textbox", { name: "Email", exact: true }).fill("not-an-email");
  await page.getByRole("button", { name: "Next", exact: true }).click();
  await page.getByRole("alert").filter({ hasText: "Enter a valid email address" }).waitFor();
  assert.equal(await page.getByText("Step 1 of 4: Your details", { exact: true }).count(), 1);
  await page.getByRole("textbox", { name: "Email", exact: true }).fill("amina@example.com");
  await page.getByRole("button", { name: "Next", exact: true }).click();
  await page.getByText("Step 2 of 4: Project details", { exact: true }).waitFor();
  assert.deepEqual(writes, []);
});

test("contact success confirms the saved enquiry and shows its returned reference", async t => {
  const page = await authenticatedPage(t);
  const writes = []; let submittedBody = null;
  await page.addInitScript(() => {
    window.turnstile = { render: (_container, options) => { options.callback?.("offline-turnstile-token"); return "offline-widget"; }, reset: () => {} };
  });
  await page.route(`${origin}/api/contact`, async route => {
    writes.push(route.request().method());
    submittedBody = route.request().postDataJSON();
    await route.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify({ ok: true, inquiryId: "00000000-0000-4000-8000-000000004444" }) });
  });
  await page.goto(`${origin}/contact`);
  await page.getByRole("textbox", { name: "Name", exact: true }).fill("Amina Yusuf");
  await page.getByRole("textbox", { name: "Email", exact: true }).fill("amina@example.com");
  await page.getByRole("button", { name: "Next", exact: true }).click();
  await page.getByRole("button", { name: "Next", exact: true }).click();
  await page.getByRole("button", { name: "Next", exact: true }).click();
  await page.getByText("I understand the", { exact: false }).waitFor();
  await page.getByRole("checkbox").check();
  await page.getByRole("button", { name: "Send Inquiry" }).click();
  await page.getByRole("status").filter({ hasText: "Your enquiry was received" }).waitFor();
  assert.equal(await page.getByText("Reference: 00000000-0000-4000-8000-000000004444", { exact: true }).count(), 1);
  assert.equal(submittedBody.draftNoticeAcknowledged, true);
  assert.equal(Object.hasOwn(submittedBody, "consent"), false);
  assert.equal(Object.hasOwn(submittedBody, "terms_accepted_at"), false);
  assert.equal(Object.hasOwn(submittedBody, "privacy_accepted_at"), false);
  assert.deepEqual(writes, ["POST"]);
});

test("Admin overview renders its shell without waiting for the count API", async t => {
  const page = await authenticatedPage(t);
  await page.route(`${origin}/api/admin/overview`, async route => {
    await new Promise(resolve => setTimeout(resolve, 1400));
    await route.continue();
  });
  await page.goto(`${origin}/admin`, { waitUntil: "domcontentloaded" });
  await page.getByRole("heading", { name: "Overview", exact: true }).waitFor();
  await page.getByRole("status", { name: "Loading overview counts", exact: true }).waitFor();
  await page.getByText("28", { exact: true }).first().waitFor();
  assert.equal(await page.getByRole("status", { name: "Loading overview counts", exact: true }).count(), 0);
});

test("Admin overview endpoint denies signed-out requests and is not cached", async t => {
  const context = await browser.newContext();
  t.after(() => context.close());
  const response = await context.request.get(`${origin}/api/admin/overview`);
  assert.equal(response.status(), 403);
  assert.match(response.headers()["cache-control"], /no-store/);
  assert.deepEqual(await response.json(), { error: "Forbidden." });
});

test("notification dispatcher reviews stale claims and does not send when a recipient opted out", async t => {
  const page = await authenticatedPage(t);
  const response = await page.request.post(`${origin}/api/internal/notifications/dispatch`, {
    headers: { "x-meridian-dispatch-secret": "offline-dispatch-secret" },
    data: { limit: 1 },
  });
  assert.equal(response.status(), 200);
  assert.deepEqual(await response.json(), {
    processed: 2,
    results: [
      { id: "00000000-0000-4000-8000-000000001812", status: "stale_outcome_needs_review" },
      { id: "00000000-0000-4000-8000-000000001806", status: "preference_disabled" },
    ],
  });
});

test("notification dispatcher closes a delivery after its fifth definite provider failure", async t => {
  const page = await authenticatedPage(t);
  const response = await page.request.post(`${origin}/api/internal/notifications/dispatch`, {
    headers: { "x-meridian-dispatch-secret": "offline-dispatch-secret" },
    data: { limit: 1 },
  });
  assert.equal(response.status(), 200);
  assert.deepEqual(await response.json(), {
    processed: 1,
    results: [{ id: "00000000-0000-4000-8000-000000001808", status: "attempts_exhausted" }],
  });
});

test("notification dispatcher leaves a retry queued until its backoff expires", async t => {
  const page = await authenticatedPage(t);
  const response = await page.request.post(`${origin}/api/internal/notifications/dispatch`, {
    headers: { "x-meridian-dispatch-secret": "offline-dispatch-secret" },
    data: { limit: 1 },
  });
  assert.equal(response.status(), 200);
  assert.deepEqual(await response.json(), { processed: 0, results: [] });
});

test("client commercial responses remain local until their transaction is verified", async t => {
  const page = await authenticatedPage(t, "00000000-0000-4000-8000-000000000002");
  const commercialPosts = [];
  page.on("request", request => {
    if (request.url() === `${origin}/api/client/commercial` && request.method() === "POST") commercialPosts.push(request);
  });
  await page.goto(`${origin}/portal/proposals/00000000-0000-4000-8000-000000000200`);
  await page.getByRole("heading", { name: "Issued proposal", exact: true }).waitFor();
  await page.getByRole("heading", { name: "Prepare a question or requested change", exact: true }).waitFor();
  await page.getByLabel("Question or requested change", { exact: true }).fill("Please clarify the proposed delivery review dates.");
  await page.getByRole("button", { name: "Review local draft", exact: true }).click();
  await page.getByRole("status").filter({ hasText: "not sent or recorded" }).waitFor();
  assert.equal(await page.getByRole("button", { name: "Accept proposal", exact: true }).count(), 0);
  assert.equal(await page.getByRole("button", { name: "Decline proposal", exact: true }).count(), 0);
  assert.deepEqual(commercialPosts, []);
  const response = await page.evaluate(async () => {
    const result = await fetch("/api/client/commercial", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ action: "accept_proposal" }) });
    return { status: result.status, cache: result.headers.get("cache-control"), body: await result.json() };
  });
  assert.equal(response.status, 410);
  assert.match(response.cache, /no-store/);
  assert.match(response.body.error, /exact-version transaction/i);
  assert.equal(commercialPosts.length, 1);
});

test("public contact route rejects oversized JSON before human verification or database work", async t => {
  const page = await authenticatedPage(t);
  const externalRequests = [];
  page.on("request", request => {
    if (new URL(request.url()).hostname !== "127.0.0.1") externalRequests.push(request.url());
  });
  const response = await page.request.post(`${origin}/api/contact`, {
    headers: { "content-type": "application/json" },
    data: JSON.stringify({ name: "Amina Yusuf", email: "amina@example.com", more: "x".repeat(17 * 1024) }),
  });
  assert.equal(response.status(), 413);
  assert.match((await response.json()).error, /too large/i);
  assert.deepEqual(externalRequests, []);
});

test("public consultation request reviews guest details without booking or sending", async t => {
  const page = await authenticatedPage(t), writes = [];
  page.on("request", request => { if (["POST", "PUT", "PATCH", "DELETE"].includes(request.method())) writes.push(request.url()); });
  await page.goto(`${origin}/consultation`);
  await page.getByRole("heading", { name: "Request a consultation", exact: true }).waitFor();
  await page.waitForFunction(() => Boolean(document.querySelector('input[type="date"]')?.getAttribute("min")));
  assert.match(await page.getByLabel("Preferred date", { exact: true }).getAttribute("min"), /^\d{4}-\d{2}-\d{2}$/);
  await page.getByLabel("Your name", { exact: true }).fill("Amina Yusuf");
  await page.getByLabel("Email", { exact: true }).fill("amina@example.com");
  await page.getByLabel("Purpose", { exact: true }).selectOption("consultation");
  await page.getByLabel("Preferred date", { exact: true }).fill("2030-06-14");
  await page.getByLabel("Preferred time", { exact: true }).selectOption("morning");
  await page.getByLabel("Time zone", { exact: true }).fill("Africa/Lagos");
  await page.getByLabel("What would you like to discuss?", { exact: true }).fill("I want to discuss a client booking platform.");
  await page.getByRole("button", { name: "Review call request", exact: true }).click();
  await page.getByText("no time is reserved", { exact: false }).waitFor();
  await page.getByText("amina@example.com", { exact: true }).waitFor();
  assert.equal(await page.getByRole("button", { name: "Send call request", exact: true }).isDisabled(), true);
  assert.deepEqual(writes, []);
  const html = await page.content();
  assert.match(html, /rel="canonical" href="https:\/\/www\.meridiansolutions\.agency\/consultation"/);
  const sitemapResponse = await fetch(`${origin}/sitemap.xml`);
  assert.equal(sitemapResponse.status, 200);
  const sitemap = await sitemapResponse.text();
  assert.match(sitemap, /https:\/\/www\.meridiansolutions\.agency\/consultation/);
  await page.goto(`${origin}/services/strategy-tech-consultations`);
  assert.equal(await page.getByRole("link", { name: "Request a Consultation", exact: true }).getAttribute("href"), "/consultation");
});

test("public FAQ page is discoverable and uses the shared home questions", async t => {
  const page = await authenticatedPage(t);
  const response = await page.request.get(`${origin}/faq`);
  assert.equal(response.status(), 200);
  const html = await response.text();
  assert.match(html, /Frequently asked questions/);
  assert.match(html, /How is pricing determined\?/);
  assert.match(html, /Start a project|Contact Meridian/);
  assert.match(html, /<link rel="canonical" href="https:\/\/www\.meridiansolutions\.agency\/faq"/);
  const sitemap = await (await page.request.get(`${origin}/sitemap.xml`)).text();
  assert.match(sitemap, /https:\/\/www\.meridiansolutions\.agency\/faq/);
});

test("public FAQ accordion exposes keyboard-operable expanded state and labelled answer panels", async t => {
  const page = await authenticatedPage(t);
  await page.goto(`${origin}/faq`);
  const question = page.getByRole("button", { name: "How is pricing determined?", exact: true });
  await question.waitFor();
  const panelId = await question.getAttribute("aria-controls");
  assert.ok(panelId);
  assert.equal(await question.getAttribute("aria-expanded"), "false");
  const panel = page.locator(`#${panelId}`);
  assert.equal(await panel.getAttribute("aria-hidden"), "true");
  assert.equal(await panel.evaluate(element => element.inert), true);
  await question.focus();
  await page.keyboard.press("Enter");
  assert.equal(await question.getAttribute("aria-expanded"), "true");
  assert.equal(await panel.getAttribute("aria-hidden"), "false");
  assert.equal(await panel.evaluate(element => element.inert), false);
  assert.equal(await panel.getAttribute("aria-labelledby"), await question.getAttribute("id"));
  await page.keyboard.press("Space");
  assert.equal(await question.getAttribute("aria-expanded"), "false");
});

test("public Privacy and Terms pages state review status and do not claim finalized legal terms", async t => {
  const page = await authenticatedPage(t);
  for (const [path, title, unapproved, limitation] of [
    ["/privacy", "Privacy Policy", "not approved as policy", "not a complete privacy policy"],
    ["/terms", "Terms of Service", "not approved as terms", "does not establish finalized legal terms"],
  ]) {
    const response = await page.request.get(`${origin}${path}`);
    assert.equal(response.status(), 200);
    const html = await response.text();
    assert.match(html, new RegExp(`<h1[^>]*>${title}<\\/h1>`));
    assert.match(html, /Publication pending/);
    assert.ok(html.includes(unapproved));
    assert.ok(html.includes(limitation));
    assert.ok(html.includes(`<link rel="canonical" href="https://www.meridiansolutions.agency${path}"`));
    assert.match(html, /<meta name="robots" content="noindex,\s*follow"/);
    const sitemap = await (await page.request.get(`${origin}/sitemap.xml`)).text();
    assert.equal(sitemap.includes(`https://www.meridiansolutions.agency${path}`), false);
  }
});

test("public AI assistance stays honest and offers published information and human contact", async t => {
  const page = await authenticatedPage(t), mutations = [], externalRequests = [];
  page.on("request", request => {
    if (["POST", "PUT", "PATCH", "DELETE"].includes(request.method())) mutations.push(request.url());
    if (new URL(request.url()).hostname !== "127.0.0.1") externalRequests.push(request.url());
  });
  const response = await page.request.get(`${origin}/assistant`);
  assert.equal(response.status(), 200);
  await page.goto(`${origin}/assistant`);
  await page.getByRole("heading", { name: "Get help finding your next step", exact: true }).waitFor();
  await page.getByRole("heading", { name: "AI responses are unavailable", exact: true }).waitFor();
  await page.getByText("No prompt or private account information is sent to a model", { exact: false }).waitFor();
  const navigation = page.getByRole("navigation", { name: "Primary navigation", exact: true });
  assert.equal(await navigation.getByRole("link", { name: "AI assistance", exact: true }).getAttribute("href"), "/assistant");
  assert.equal(await page.getByRole("link", { name: "Frequently asked questions", exact: true }).getAttribute("href"), "/faq");
  assert.equal(await page.getByRole("link", { name: "Contact Meridian", exact: true }).getAttribute("href"), "/contact");
  const html = await page.content();
  assert.match(html, /rel="canonical" href="https:\/\/www\.meridiansolutions\.agency\/assistant"/);
  const sitemap = await (await page.request.get(`${origin}/sitemap.xml`)).text();
  assert.match(sitemap, /https:\/\/www\.meridiansolutions\.agency\/assistant/);
  assert.deepEqual(mutations, []);
  assert.deepEqual(externalRequests, []);
});

test("cookie preferences are versioned, reopenable and explicit that analytics is not connected", async t => {
  const page = await authenticatedPage(t);
  await page.goto(`${origin}/terms`);
  const region = page.getByRole("region", { name: "Cookie preferences", exact: true });
  await region.waitFor();
  await region.getByText("No analytics provider is currently connected.", { exact: false }).waitFor();
  await region.getByRole("button", { name: "Manage", exact: true }).click();
  const analytics = page.getByLabel("Allow future analytics cookies", { exact: true });
  await analytics.check();
  await region.getByRole("button", { name: "Save preferences", exact: true }).click();
  assert.equal(await region.count(), 0);
  const stored = await page.evaluate(() => JSON.parse(localStorage.getItem("meridian_cookie_preferences")));
  assert.deepEqual({ schemaVersion: stored.schemaVersion, essential: stored.essential, analytics: stored.analytics }, { schemaVersion: 1, essential: true, analytics: true });
  await page.reload();
  assert.equal(await page.getByRole("region", { name: "Cookie preferences", exact: true }).count(), 0);
  await page.getByRole("button", { name: "Cookie preferences", exact: true }).click();
  const reopened = page.getByRole("region", { name: "Cookie preferences", exact: true });
  await reopened.waitFor();
  await reopened.getByLabel("Allow future analytics cookies", { exact: true }).waitFor();
  assert.equal(await reopened.getByLabel("Allow future analytics cookies", { exact: true }).isChecked(), true);
  await reopened.getByRole("button", { name: "Decline analytics", exact: true }).click();
  assert.equal((await page.evaluate(() => JSON.parse(localStorage.getItem("meridian_cookie_preferences")))).analytics, false);
});

test("cookie preferences reject old unversioned choices and report storage failure", async t => {
  const page = await authenticatedPage(t);
  await page.addInitScript(() => {
    localStorage.setItem("meridian_cookie_preferences", JSON.stringify({ essential: true, analytics: true, date: "2026-02-01T00:00:00Z" }));
    const set = Storage.prototype.setItem;
    Storage.prototype.setItem = function(key, value) { if (key === "meridian_cookie_preferences") throw new Error("blocked"); return set.call(this, key, value); };
  });
  await page.goto(`${origin}/terms`);
  const region = page.getByRole("region", { name: "Cookie preferences", exact: true });
  await region.waitFor();
  await region.getByRole("button", { name: "Decline analytics", exact: true }).click();
  await page.getByRole("alert").filter({ hasText: "could not be saved" }).waitFor();
  assert.equal(await region.count(), 1);
});

test("public Blog and Portfolio show unavailable states instead of false empty content", async t => {
  const page = await authenticatedPage(t);
  await page.goto(`${origin}/blog`);
  await page.getByRole("alert").filter({ hasText: "Published articles are temporarily unavailable" }).waitFor();
  await page.goto(`${origin}/portfolio`);
  await page.getByRole("alert").filter({ hasText: "Published client projects are temporarily unavailable" }).waitFor();
  await page.getByRole("link", { name: /CarePath: Clinic Booking System/ }).waitFor();
});

test("Admin service draft is validated locally and cannot change public content", async t => {
  const page = await authenticatedPage(t);
  const mutations = [];
  page.on("request", request => {
    if (["POST", "PUT", "PATCH", "DELETE"].includes(request.method())) mutations.push(request.url());
  });
  await page.goto(`${origin}/admin/services/new`);
  await page.getByRole("heading", { name: "Prepare service draft", exact: true }).waitFor();
  await page.getByLabel("Service name").fill("Custom Workflow Platforms");
  await page.getByLabel("URL slug").fill("custom-workflow-platforms");
  await page.getByLabel("Enquiry service label").fill("Workflow Platform");
  await page.getByLabel("Public summary").fill("Purpose-built workflow platforms for teams with specific operating needs.");
  await page.getByLabel("Public description").fill("We plan and build software around the real work your team needs to complete, with clear delivery stages and ownership.");
  await page.getByLabel("Display order").fill("10");
  await page.getByRole("button", { name: "Review service draft" }).click();
  await page.getByRole("status").filter({ hasText: "No service record was created or changed" }).waitFor();
  assert.equal(await page.getByRole("heading", { name: "Custom Workflow Platforms", exact: true }).count(), 1);
  assert.equal(await page.getByRole("button", { name: "Save draft unavailable" }).isDisabled(), true);
  assert.equal(await page.getByRole("button", { name: "Publish unavailable" }).isDisabled(), true);
  await page.getByRole("button", { name: "Edit draft" }).click();
  assert.equal(await page.getByLabel("Service name").inputValue(), "Custom Workflow Platforms");
  assert.deepEqual(mutations, []);
});

test("Admin public team profile preparation excludes HR context and never publishes", async t => {
  const page = await authenticatedPage(t);
  const mutations = [];
  page.on("request", request => {
    if (["POST", "PUT", "PATCH", "DELETE"].includes(request.method())) mutations.push(request.url());
  });
  await page.goto(`${origin}/admin/team/new`);
  await page.getByRole("heading", { name: "Prepare public team profile", exact: true }).waitFor();
  await page.getByLabel("Public display name").fill("Ada Example");
  await page.getByLabel("Professional title").fill("Product Designer");
  await page.getByLabel("Display order").fill("12");
  await page.getByRole("button", { name: "Review profile draft" }).click();
  await page.getByRole("status").filter({ hasText: "does not verify a person's consent" }).waitFor();
  assert.equal(await page.getByRole("heading", { name: "Ada Example", exact: true }).count(), 1);
  assert.equal(await page.getByRole("button", { name: "Save profile unavailable" }).isDisabled(), true);
  assert.equal(await page.getByRole("button", { name: "Publish unavailable" }).isDisabled(), true);
  assert.deepEqual(mutations, []);
});

test("Admin blog draft previews article SEO locally and never saves or publishes", async t => {
  const page = await authenticatedPage(t);
  const mutations = [];
  page.on("request", request => {
    if (["POST", "PUT", "PATCH", "DELETE"].includes(request.method())) mutations.push(request.url());
  });
  await page.goto(`${origin}/admin/blog/new`);
  await page.getByRole("heading", { name: "Prepare article draft", exact: true }).waitFor();
  await page.getByLabel("Article title").fill("Designing useful client software");
  await page.getByLabel("URL slug").fill("designing-useful-client-software");
  await page.getByLabel("Excerpt and search description").fill("A practical overview of how teams can shape software around real client workflows and maintain clear delivery decisions.");
  await page.getByLabel("Article body").fill("A useful software project begins with a clear view of the work people need to do. Teams can map important paths, test assumptions and make delivery choices with client context. This article expands on those practices and the details that help products remain understandable as they grow.");
  await page.getByRole("button", { name: "Review article draft" }).click();
  await page.getByRole("status").filter({ hasText: "No article was saved, published or made indexable" }).waitFor();
  assert.equal(await page.getByText("Canonical path: /blog/designing-useful-client-software", { exact: true }).count(), 1);
  assert.equal(await page.getByRole("button", { name: "Save draft unavailable" }).isDisabled(), true);
  assert.equal(await page.getByRole("button", { name: "Publish unavailable" }).isDisabled(), true);
  assert.deepEqual(mutations, []);
});

test("Admin testimonial preparation keeps consent unverified and prevents publication", async t => {
  const page = await authenticatedPage(t);
  const mutations = [];
  page.on("request", request => {
    if (["POST", "PUT", "PATCH", "DELETE"].includes(request.method())) mutations.push(request.url());
  });
  await page.goto(`${origin}/admin/testimonials/new`);
  await page.getByRole("heading", { name: "Prepare testimonial", exact: true }).waitFor();
  await page.getByLabel("Public attribution (optional)").fill("A client");
  await page.getByLabel("Service or relationship context").fill("Custom software project");
  await page.getByLabel("Testimonial text").fill("The team helped us make our project goals clear and kept the delivery process easy to follow.");
  await page.getByRole("button", { name: "Review testimonial" }).click();
  await page.getByRole("status").filter({ hasText: "Consent is unverified" }).waitFor();
  assert.equal(await page.getByRole("button", { name: "Save unavailable" }).isDisabled(), true);
  assert.equal(await page.getByRole("button", { name: "Publish unavailable" }).isDisabled(), true);
  assert.deepEqual(mutations, []);
});

test("Admin portfolio draft distinguishes concept work and keeps publication unavailable", async t => {
  const page = await authenticatedPage(t);
  const mutations = [];
  page.on("request", request => {
    if (["POST", "PUT", "PATCH", "DELETE"].includes(request.method())) mutations.push(request.url());
  });
  await page.goto(`${origin}/admin/portfolio/new`);
  await page.getByRole("heading", { name: "Prepare portfolio entry", exact: true }).waitFor();
  await page.getByLabel("Project title").fill("Clinic Booking Experience");
  await page.getByLabel("URL slug").fill("clinic-booking-experience");
  await page.getByLabel("Project classification").selectOption("concept");
  await page.getByLabel("Industry").fill("Healthcare");
  await page.getByLabel("Portfolio summary").fill("A concept exploration of clinic scheduling and patient booking workflows.");
  await page.getByLabel("Case study description").fill("This concept explores how a clinic could make appointment scheduling clearer for staff and patients. It is design exploration only and does not represent delivered client work or measured outcomes.");
  await page.getByRole("button", { name: "Review portfolio draft" }).click();
  await page.getByRole("status").filter({ hasText: "Consent and source verification are unverified" }).waitFor();
  assert.equal(await page.getByRole("heading", { name: "Clinic Booking Experience", exact: true }).count(), 1);
  assert.equal(await page.getByText("Concept project", { exact: true }).count(), 1);
  assert.equal(await page.getByRole("button", { name: "Publish unavailable" }).isDisabled(), true);
  assert.deepEqual(mutations, []);
});

test("AI usage policy preparation validates and reviews locally without sending a mutation", async t => {
  const page = await authenticatedPage(t);
  const mutations = [];
  page.on("request", request => {
    if (["POST", "PUT", "PATCH", "DELETE"].includes(request.method())) mutations.push(request.url());
  });
  await page.goto(`${origin}/admin/ai`);
  await page.getByRole("heading", { name: "AI operations preparation", exact: true }).waitFor();
  await page.getByLabel("Provider balance currency").fill("ngn");
  await page.getByLabel("Daily token limit per user").fill("5000");
  await page.getByLabel("Token limit per conversation").fill("2000");
  await page.getByLabel("Maximum balance evidence age (minutes)").fill("15");
  await page.getByLabel("Warning balance threshold (minor units)").fill("100");
  await page.getByLabel("Critical balance cutoff (minor units)").fill("200");
  await page.getByRole("button", { name: "Review proposed limits" }).click();
  await page.getByRole("alert").filter({ hasText: "warning at or above critical" }).waitFor();
  await page.getByLabel("Critical balance cutoff (minor units)").fill("50");
  await page.getByRole("button", { name: "Review proposed limits" }).click();
  await page.getByRole("status").filter({ hasText: "no settings changed and no AI request can use this draft" }).waitFor();
  assert.equal(await page.getByText("NGN", { exact: true }).count(), 1);
  assert.equal(await page.getByRole("button", { name: "Save unavailable" }).isDisabled(), true);
  const downloadPromise = page.waitForEvent("download");
  await page.getByRole("button", { name: "Download unapproved policy review", exact: true }).click();
  const download = await downloadPromise;
  assert.equal(download.suggestedFilename(), "meridian-ai-usage-policy-ngn.md");
  const stream = await download.createReadStream();
  const chunks = [];
  for await (const chunk of stream) chunks.push(chunk);
  const reviewCopy = Buffer.concat(chunks).toString("utf8");
  assert.match(reviewCopy, /unapproved local preparation/);
  assert.match(reviewCopy, /Warning balance threshold: 100 NGN minor units/);
  assert.match(reviewCopy, /not saved or enforced/);
  assert.deepEqual(mutations, []);
});

test("permission decisions require the assigned non-requester and stay local until governance writes exist", async t => {
  const page = await authenticatedPage(t);
  const writes = [];
  page.on("request", request => {
    if (["POST", "PUT", "PATCH", "DELETE"].includes(request.method())) writes.push(request.url());
  });
  await page.goto(`${origin}/admin/permissions/00000000-0000-4000-8000-000000004200`);
  await page.getByRole("heading", { name: "Prepare an access decision", exact: true }).waitFor();
  assert.equal(await page.getByRole("radio", { name: /Approve request/ }).isChecked(), false);
  assert.equal(await page.getByRole("radio", { name: /Decline request/ }).isChecked(), false);
  const reason = page.getByLabel("Decision reason");
  await reason.fill("The requested project edit scope is required for the current assignment.");
  await page.getByRole("button", { name: "Review proposed decision" }).click();
  await page.getByRole("alert").filter({ hasText: "Choose whether to recommend approval or decline" }).waitFor();
  await page.getByRole("radio", { name: /Decline request/ }).check();
  await reason.fill("Too short");
  assert.equal(await reason.evaluate(element => element.validity.tooShort), true);
  await reason.fill("The requested project edit scope is required for the current assignment.");
  await page.getByRole("button", { name: "Review proposed decision" }).click();
  await page.getByRole("alert").filter({ hasText: "Confirm that you reviewed the exact requested permission and scope" }).waitFor();
  await page.getByRole("checkbox").nth(0).check();
  await page.getByRole("button", { name: "Review proposed decision" }).click();
  await page.getByRole("alert").filter({ hasText: "Confirm that you reviewed the requested start and expiry dates" }).waitFor();
  await page.getByRole("checkbox").nth(1).check();
  await page.getByRole("button", { name: "Review proposed decision" }).click();
  await page.getByRole("status").filter({ hasText: "no decision was recorded and access did not change" }).waitFor();
  await page.getByText("Scope review", { exact: true }).waitFor();
  await page.getByText("Requested window review", { exact: true }).waitFor();
  assert.equal(await page.getByText("Decline request", { exact: true }).count(), 1);
  assert.equal(await page.getByRole("button", { name: "Record decision unavailable" }).isDisabled(), true);
  await page.goto(`${origin}/admin/permissions/00000000-0000-4000-8000-000000004201`);
  await page.getByRole("heading", { name: "Decision preparation unavailable", exact: true }).waitFor();
  await page.getByText("You cannot review your own permission request.", { exact: false }).waitFor();
  assert.equal(await page.getByRole("button", { name: "Review proposed decision" }).count(), 0);
  assert.deepEqual(writes, []);
});

test("internal users can prepare permission request context without submitting or granting access", async t => {
  const page = await authenticatedPage(t, "00000000-0000-4000-8000-000000000003");
  const writes = [];
  page.on("request", request => {
    if (["POST", "PUT", "PATCH", "DELETE"].includes(request.method())) writes.push(request.url());
  });
  await page.goto(`${origin}/admin/permissions/request`);
  await page.getByRole("heading", { name: "Request a permission", exact: true }).waitFor();
  await page.getByLabel("Permission key").fill("projects.edit");
  await page.getByLabel("Requested scope").selectOption("project");
  await page.getByLabel("Scope record ID").fill("00000000-0000-4000-8000-000000000950");
  await page.getByLabel("Requested start (optional)").fill("2026-03-10T10:00");
  await page.getByLabel("Requested expiry (optional)").fill("2026-03-09T10:00");
  await page.getByLabel("Work need").fill("Update assigned project delivery dates for the active client review.");
  await page.getByRole("button", { name: "Review request" }).click();
  await page.getByRole("alert").filter({ hasText: "Expiry must be later than the requested start time" }).waitFor();
  await page.getByLabel("Requested expiry (optional)").fill("2026-03-20T10:00");
  await page.getByRole("button", { name: "Review request" }).click();
  await page.getByRole("status").filter({ hasText: "request was not saved or routed" }).waitFor();
  assert.equal(await page.getByText("projects.edit", { exact: true }).count(), 1);
  assert.equal(await page.getByRole("button", { name: "Submit unavailable" }).isDisabled(), true);

  const clientPage = await authenticatedPage(t, "00000000-0000-4000-8000-000000000002");
  await clientPage.goto(`${origin}/admin/permissions/request`);
  await clientPage.getByRole("heading", { name: "Internal account required", exact: true }).waitFor();
  assert.equal(await clientPage.getByLabel("Permission key").count(), 0);
  assert.deepEqual(writes, []);
});

test("invitation preparation separates role and relationship, blocks self-invites and sends nothing", async t => {
  const page = await authenticatedPage(t), writes = [];
  page.on("request", request => { if (["POST", "PUT", "PATCH", "DELETE"].includes(request.method())) writes.push(request.url()); });
  await page.goto(`${origin}/admin/invitations/new`);
  await page.getByRole("heading", { name: "Prepare an invitation", exact: true }).waitFor();
  await page.getByLabel(/^Recipient email/).fill("FOUNDER@example.invalid");
  await page.getByLabel(/^Intended application role/).selectOption("admin");
  await page.getByLabel(/^Working relationship/).selectOption("employee");
  await page.getByLabel(/^Invitation rationale/).fill("Prepare an authorized account for a delivery team member.");
  await page.getByRole("button", { name: "Review invitation", exact: true }).click();
  await page.getByRole("alert").filter({ hasText: "own current account" }).waitFor();

  await page.getByLabel(/^Recipient email/).fill("new.contractor@example.invalid");
  await page.getByLabel(/^Intended application role/).selectOption("staff");
  await page.getByLabel(/^Working relationship/).selectOption("contractor");
  await page.getByRole("button", { name: "Review invitation", exact: true }).click();
  await page.getByRole("status").filter({ hasText: "No invitation, user account" }).waitFor();
  await page.getByText("new.contractor@example.invalid", { exact: true }).waitFor();
  await page.getByText("contractor", { exact: true }).waitFor();
  assert.equal(await page.getByRole("button", { name: "Send invitation unavailable", exact: true }).isDisabled(), true);
  await page.getByRole("button", { name: "Edit invitation", exact: true }).click();
  assert.notEqual(await page.getByRole("option", { name: /super_admin.*protected owner governance/ }).getAttribute("disabled"), null);
  assert.equal(await page.getByLabel(/^Intended application role/).inputValue(), "staff");
  assert.deepEqual(writes, []);

  const staff = await authenticatedPage(t, "00000000-0000-4000-8000-000000000003");
  await staff.goto(`${origin}/admin/invitations/new`);
  await staff.getByRole("heading", { name: "Permission required", exact: true }).waitFor();
});

test("project task preparation requires a client title for shared work and never saves or assigns", async t => {
  const page = await authenticatedPage(t);
  const writes = [];
  page.on("request", request => {
    if (["POST", "PUT", "PATCH", "DELETE"].includes(request.method())) writes.push(request.url());
  });
  await page.goto(`${origin}/admin/projects/00000000-0000-4000-8000-000000000950?tab=delivery`);
  await page.getByRole("heading", { name: "Prepare a delivery task", exact: true }).waitFor();
  await page.getByText(/Assignee: Test super administrator/).waitFor();
  await page.getByLabel("Milestone").selectOption({ label: "Design review" });
  await page.getByLabel(/Planned assignee/).selectOption({ label: "Test super administrator" });
  await page.getByLabel("Visibility").selectOption("client");
  await page.getByLabel("Internal task title").fill("Review booking flow");
  const clientTitle = page.getByLabel("Client-facing title");
  await clientTitle.fill("Confirm the booking experience");
  await page.getByLabel("Description").fill("Review the booking flow with the project team.");
  await page.getByLabel("Due date").fill("2026-03-20");
  await page.getByRole("button", { name: "Review task preparation" }).click();
  await page.getByRole("status").filter({ hasText: "no task was saved, assigned or shared" }).waitFor();
  assert.equal(await page.getByText("Review booking flow", { exact: true }).count(), 1);
  assert.equal(await page.getByText("Test super administrator", { exact: true }).count(), 1);
  assert.equal(await page.getByText("Confirm the booking experience", { exact: true }).count(), 1);
  assert.equal(await page.getByRole("button", { name: "Save task unavailable" }).isDisabled(), true);
  await page.getByRole("button", { name: "Edit task preparation" }).click();
  assert.equal(await clientTitle.inputValue(), "Confirm the booking experience");
  assert.deepEqual(writes, []);
});

test("project delivery hides unresolved task profile identifiers", async t => {
  const page = await authenticatedPage(t);
  await page.goto(`${origin}/admin/projects/00000000-0000-4000-8000-000000000960?tab=delivery`);
  await page.getByText(/Assignee: Assignee unavailable/).waitFor();
  await page.getByRole("alert").filter({ hasText: "Raw account identifiers are hidden" }).waitFor();
  assert.equal((await page.content()).includes("00000000-0000-4000-8000-000000007777"), false);
});

test("Admin project documents open only through the private-file gateway", async t => {
  const page = await authenticatedPage(t);
  const bodies = [];
  await page.route("**/functions/v1/meridian-file-url", async route => {
    bodies.push(route.request().postDataJSON());
    await route.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify({ signed_url: `${process.env.NEXT_PUBLIC_SUPABASE_URL}/storage/v1/object/sign/offline-project-document?token=offline-test` }) });
  });
  await page.goto(`${origin}/admin/projects/00000000-0000-4000-8000-000000000950?tab=documents`);
  await page.getByRole("heading", { name: "Project documents", exact: true }).waitFor();
  await page.getByRole("heading", { name: "Project scope", exact: true }).waitFor();
  await page.getByRole("button", { name: "Open", exact: true }).click();
  await page.getByRole("link", { name: "open the file in a new tab", exact: true }).waitFor();
  assert.deepEqual(bodies, [{ document_id: "00000000-0000-4000-8000-000000000954", download: false }]);
});

test("project template outline stays in preparation until template storage and copy rules are verified", async t => {
  const page = await authenticatedPage(t), writes = [];
  page.on("request", request => { if (["POST", "PUT", "PATCH", "DELETE"].includes(request.method())) writes.push(request.url()); });
  await page.goto(`${origin}/admin/projects/templates`);
  await page.getByRole("heading", { name: "Project delivery templates", exact: true }).waitFor();
  await page.getByLabel("Template name").fill("Client portal launch");
  await page.getByLabel("Service or delivery type").fill("Web platform delivery");
  await page.getByLabel("Client outcome").fill("Deliver an accessible portal with scoped project updates and billing records.");
  await page.getByLabel(/Milestone sequence/).fill("Discovery and scope\nDesign review\nBuild and acceptance");
  await page.getByLabel(/Starter tasks/).fill("Confirm access boundaries\nReview responsive screens\nPrepare handover notes");
  await page.getByLabel(/Team-role coverage/).fill("Primary project manager\nBackup project manager\nProduct designer\nDelivery engineer");
  await page.getByLabel(/Client acceptance criteria/).fill("All agreed portal pages work at supported screen sizes\nClient can access only their own project records");
  await page.getByLabel(/Handoff checklist/).fill("Share approved operating guide\nTransfer agreed source and credentials securely");
  await page.getByLabel("Client visibility guidance").fill("Share approved milestone names, dates and client-ready updates only.");
  await page.getByLabel("Version rationale").fill("Initial outline for structured delivery planning.");
  await page.getByRole("button", { name: "Review template outline", exact: true }).click();
  await page.getByRole("status").filter({ hasText: "no template was saved, approved or copied into a project" }).waitFor();
  await page.getByText("Discovery and scope", { exact: true }).waitFor();
  await page.getByText("Backup project manager", { exact: true }).waitFor();
  await page.getByText("Client acceptance criteria", { exact: true }).waitFor();
  await page.getByText("Handoff checklist", { exact: true }).waitFor();
  assert.equal(await page.getByRole("button", { name: "Save template unavailable", exact: true }).isDisabled(), true);
  await page.getByRole("button", { name: "Edit template outline", exact: true }).click();
  assert.equal(await page.getByLabel("Template name").inputValue(), "Client portal launch");
  assert.deepEqual(writes, []);

  const client = await authenticatedPage(t, "00000000-0000-4000-8000-000000000002");
  await client.goto(`${origin}/admin/projects/templates`);
  await client.getByRole("heading", { name: "Permission required", exact: true }).waitFor();
});

test("project updates keep private context separate from the client message and never send it", async t => {
  const page = await authenticatedPage(t);
  const writes = [];
  page.on("request", request => {
    if (["POST", "PUT", "PATCH", "DELETE"].includes(request.method())) writes.push(request.url());
  });
  await page.goto(`${origin}/admin/projects/00000000-0000-4000-8000-000000000950?tab=updates`);
  await page.getByRole("heading", { name: "Prepare a project update", exact: true }).waitFor();
  await page.getByLabel("Update title").fill("Design review progress");
  await page.getByRole("button", { name: "Review update", exact: true }).click();
  await page.getByRole("alert").filter({ hasText: "Enter a client-facing update, internal context, or both" }).waitFor();
  const privateText = "PRIVATE-DELIVERY-REASON: the assigned vendor needs a revised estimate.";
  const clientText = "The design review is complete. We will share the revised delivery date after the team confirms the schedule.";
  await page.getByLabel("Client-facing update").fill(clientText);
  await page.getByLabel("Private internal context").fill(privateText);
  await page.getByRole("button", { name: "Review update", exact: true }).click();
  await page.getByRole("status").filter({ hasText: "nothing was saved or sent and the project status did not change" }).waitFor();
  await page.getByText(clientText, { exact: true }).waitFor();
  await page.getByText(privateText, { exact: true }).waitFor();
  assert.equal(await page.getByRole("button", { name: "Save or send unavailable" }).isDisabled(), true);
  assert.deepEqual(writes, []);
});

test("incident preparation requires separate response owners and cannot record or notify", async t => {
  const page = await authenticatedPage(t);
  const writes = [];
  page.on("request", request => {
    if (["POST", "PUT", "PATCH", "DELETE"].includes(request.method())) writes.push(request.url());
  });
  await page.goto(`${origin}/admin/incidents`);
  await page.getByRole("heading", { name: "Prepare an incident response", exact: true }).waitFor();
  const leadOwner=page.getByLabel("Proposed incident lead role or team");const communicationsOwner=page.getByLabel("Proposed communications owner role or team");
  const leadDescription=await leadOwner.getAttribute("aria-describedby");const communicationsDescription=await communicationsOwner.getAttribute("aria-describedby");
  assert.ok(leadDescription);assert.ok(communicationsDescription);assert.notEqual(leadDescription,communicationsDescription);
  assert.equal(await page.locator(`#${leadDescription}`).count(),1);assert.equal(await page.locator(`#${communicationsDescription}`).count(),1);
  await page.getByLabel("Severity").selectOption("Critical");
  await page.getByLabel("Affected service or system").fill("Client portal availability");
  await page.getByLabel("Short summary").fill("Portal requests are timing out");
  await page.getByLabel("Detection time").fill("2026-03-20T10:00");
  await page.getByLabel("Known impact").fill("Some users cannot load the client project workspace.");
  await page.getByLabel("Containment or immediate action").fill("The on-call engineer is checking the failing service boundary.");
  await page.getByLabel("Proposed incident lead role or team").fill("on-call operations lead");
  await page.getByLabel("Proposed communications owner role or team").fill("on-call operations lead");
  await page.getByLabel("Next update time").fill("2026-03-20T10:30");
  await page.getByLabel("Recovery verification criteria").fill("Confirm portal reads succeed and permission checks still reject foreign accounts.");
  await page.getByRole("button", { name: "Review response preparation" }).click();
  await page.getByRole("alert").filter({ hasText: "separate incident lead and communications owner" }).waitFor();
  await page.getByLabel("Proposed communications owner role or team").fill("client communications team");
  await page.getByRole("button", { name: "Review response preparation" }).click();
  await page.getByRole("status").filter({ hasText: "no incident was recorded and no responder was notified" }).waitFor();
  await page.getByText("Proposed incident lead role/team", { exact: true }).waitFor();
  await page.getByText("Use role or team labels for proposed owners", { exact: false }).waitFor();
  assert.equal(await page.getByText("Critical", { exact: true }).count(), 2);
  assert.equal(await page.getByRole("button", { name: "Record incident unavailable" }).isDisabled(), true);
  assert.deepEqual(writes, []);
});

test("FAQ draft review validates content and never saves or publishes", async t => {
  const page = await authenticatedPage(t);
  const writes = [];
  page.on("request", request => {
    if (["POST", "PUT", "PATCH", "DELETE"].includes(request.method())) writes.push(request.url());
  });
  await page.goto(`${origin}/admin/faqs/new`);
  await page.getByRole("heading", { name: "Prepare FAQ draft", exact: true }).waitFor();
  await page.getByLabel("Question").fill("How are project updates shared?");
  await page.getByLabel("Answer").fill("We share approved delivery updates in your client workspace and identify the next confirmed action.");
  await page.getByLabel("Category (optional)").fill("Project delivery");
  await page.getByLabel("Display order").fill("12");
  await page.getByLabel("Prepare this item as featured").check();
  await page.getByRole("button", { name: "Review FAQ draft" }).click();
  await page.getByRole("status").filter({ hasText: "No FAQ record was created or changed" }).waitFor();
  assert.equal(await page.getByRole("heading", { name: "How are project updates shared?", exact: true }).count(), 1);
  assert.equal(await page.getByText("Project delivery · Draft · Order 12 · Featured", { exact: true }).count(), 1);
  assert.equal(await page.getByRole("button", { name: "Save draft unavailable" }).isDisabled(), true);
  assert.equal(await page.getByRole("button", { name: "Publish unavailable" }).isDisabled(), true);
  await page.getByRole("button", { name: "Edit draft" }).click();
  assert.equal(await page.getByLabel("Answer").inputValue(), "We share approved delivery updates in your client workspace and identify the next confirmed action.");
  assert.deepEqual(writes, []);
});

test("privacy request preparation plans data handling without collecting identifiers or claiming verification", async t => {
  const page = await authenticatedPage(t);
  const writes = [];
  page.on("request", request => {
    if (["POST", "PUT", "PATCH", "DELETE"].includes(request.method())) writes.push(request.url());
  });
  await page.goto(`${origin}/admin/privacy-requests`);
  await page.getByRole("heading", { name: "Prepare intake and handling", exact: true }).waitFor();
  await page.getByRole("button", { name: "Review handling plan" }).click();
  await page.getByRole("alert").filter({ hasText: "select at least one checkpoint to plan" }).waitFor();
  await page.getByLabel("Request type").selectOption("Deletion request");
  await page.getByLabel("Provisional data area").selectOption("Account and profile data");
  await page.getByLabel("Next handling step (no identifying details)").fill("Confirm the relevant data sources through the approved private workflow.");
  await page.getByLabel("Plan identity and authority verification").check();
  await page.getByLabel("Plan completion evidence and retention outcome").check();
  await page.getByRole("button", { name: "Review handling plan" }).click();
  await page.getByRole("status").filter({ hasText: "no request was accepted, no identity or authority was verified" }).waitFor();
  assert.equal(await page.getByText("Deletion request", { exact: true }).count(), 1);
  assert.equal(await page.getByText("Account and profile data", { exact: true }).count(), 1);
  assert.equal(await page.getByRole("button", { name: "Submit request unavailable" }).isDisabled(), true);
  await page.getByRole("button", { name: "Edit handling plan" }).click();
  assert.equal(await page.getByLabel("Next handling step (no identifying details)").inputValue(), "Confirm the relevant data sources through the approved private workflow.");
  assert.deepEqual(writes, []);
});

test("restore drill preparation keeps backups unverified and cannot execute a restore", async t => {
  const page = await authenticatedPage(t);
  const writes = [];
  page.on("request", request => {
    if (["POST", "PUT", "PATCH", "DELETE"].includes(request.method())) writes.push(request.url());
  });
  await page.goto(`${origin}/admin/recovery`);
  await page.getByRole("heading", { name: "Prepare a restore drill", exact: true }).waitFor();
  await page.getByLabel("Service or system in scope").fill("   ");
  await page.getByLabel("Proposed non-sensitive scope").fill(" ");
  await page.getByRole("button", { name: "Review restore plan" }).click();
  await page.getByRole("alert").filter({ hasText: "at least two non-space characters" }).waitFor();
  await page.getByLabel("Service or system in scope").fill("Client portal");
  await page.getByLabel("Proposed non-sensitive scope").fill("Isolated restore rehearsal for core portal records.");
  await page.getByRole("button", { name: "Review restore plan" }).click();
  await page.getByRole("alert").filter({ hasText: "Select at least one recovery checkpoint" }).waitFor();
  await page.getByLabel("Restore into an isolated non-production environment").check();
  await page.getByLabel("Verify authentication, authorization boundaries and data consistency").check();
  await page.getByRole("button", { name: "Review restore plan" }).click();
  await page.getByRole("status").filter({ hasText: "backup coverage remains unknown, no restore was run" }).waitFor();
  assert.equal(await page.getByRole("button", { name: "Record restore drill unavailable" }).isDisabled(), true);
  assert.deepEqual(writes, []);
});

test("Admin support response review keeps private notes separate and does not update the case", async t => {
  const page = await authenticatedPage(t);
  const writes = [];
  page.on("request", request => {
    if (["POST", "PUT", "PATCH", "DELETE"].includes(request.method())) writes.push(request.url());
  });
  await page.goto(`${origin}/admin/support/00000000-0000-4000-8000-000000001300`);
  await page.getByRole("heading", { name: "Delivery question", exact: true }).waitFor();
  assert.equal((await page.content()).includes("SUPPORT-PRIVATE-SECRET"), false);
  await page.getByLabel("Client-facing update").fill("We are checking the delivery timeline and will confirm the next step after the project lead reviews it.");
  await page.getByLabel("Internal next action").fill("Ask the project lead to confirm the review date before preparing the client update.");
  await page.getByLabel("Internal follow-up note").fill("Confirm the owner and handoff internally before sending the client update.");
  await page.getByRole("button", { name: "Review preparation" }).click();
  await page.getByRole("status").filter({ hasText: "No reply was sent, no case status changed" }).waitFor();
  await page.getByText("Current recorded status", { exact: true }).waitFor();
  await page.getByText("Internal next action", { exact: true }).waitFor();
  await page.getByText("Internal follow-up note", { exact: true }).waitFor();
  assert.equal(await page.getByRole("button", { name: "Save and send unavailable" }).isDisabled(), true);
  await page.goto(`${origin}/admin/support/00000000-0000-4000-8000-000000001304`);
  await page.getByRole("heading", { name: "Closed support case", exact: true }).waitFor();
  await page.getByRole("heading", { name: "Response preparation unavailable", exact: true }).waitFor();
  assert.equal(await page.getByLabel("Client-facing update").count(), 0);
  assert.deepEqual(writes, []);
});

test("Admin proposal draft preparation stays local and draft APIs are disabled", async t => {
  const page = await authenticatedPage(t);
  const writes = [];
  page.on("request", request => {
    if (request.url() === `${origin}/api/admin/proposals` && !["GET", "HEAD"].includes(request.method())) writes.push(request.method());
  });
  await page.goto(`${origin}/admin/proposals/new`);
  await page.getByRole("heading", { name: "New proposal", exact: true }).waitFor();
  await page.getByLabel("Recipient", { exact: true }).selectOption({ label: "Client Demo (client@example.invalid)" });
  await page.getByLabel("Title", { exact: true }).fill("Offline website proposal");
  await page.getByLabel("Summary", { exact: true }).fill("Client acquisition website");
  await page.getByLabel("Scope", { exact: true }).fill("Initial scope");
  await page.getByLabel("Deliverables", { exact: false }).fill("Homepage\nContact form");
  await page.getByLabel("Total amount", { exact: false }).fill("1234.50");
  await page.getByRole("button", { name: "Review draft", exact: true }).click();
  await page.getByRole("region", { name: "Proposal draft review" }).getByRole("status").filter({ hasText: "not saved, issued or sent" }).waitFor();
  assert.equal(await page.getByText("NGN 1234.50", { exact: true }).count(), 1);
  assert.deepEqual(writes, []);
  const direct = await page.evaluate(async () => {
    const values = await Promise.all(["POST", "PATCH"].map(async method => {
      const result = await fetch("/api/admin/proposals", { method, headers: { "Content-Type": "application/json" }, body: JSON.stringify({ title: "Unsafe direct write" }) });
      return { status: result.status, cache: result.headers.get("cache-control") };
    }));
    return values;
  });
  assert.deepEqual(direct.map(value => value.status), [410, 410]);
  assert.ok(direct.every(value => value.cache?.includes("no-store")));
  assert.deepEqual(writes, ["POST", "PATCH"]);
});

test("issued proposals remain read-only in the workspace and reject draft-save attempts", async t => {
  const page = await authenticatedPage(t);
  await page.goto(`${origin}/admin/proposals/00000000-0000-4000-8000-000000000200`);
  await page.getByText("This proposal is read-only.", { exact: false }).waitFor();
  assert.equal(await page.getByLabel("Scope", { exact: true }).isDisabled(), true);
  assert.equal(await page.getByRole("button", { name: "Review draft", exact: true }).count(), 0);
  const result = await page.evaluate(async () => (await fetch("/api/admin/proposals", { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ id: "00000000-0000-4000-8000-000000000200", expected_version: "2026-01-01T00:00:00.000Z", fields: { title: "Overwrite", summary: "", scope: "Changed", deliverables: [], exclusions: [], total_amount: "0", currency: "NGN", expires_at: null } }) })).status);
  assert.equal(result, 410);
});

test("PKCE callback returns session cookies on its redirect and preserves the requested workspace", async t => {
  const page = await authenticatedPage(t);
  const ref = new URL(process.env.NEXT_PUBLIC_SUPABASE_URL).hostname.split(".")[0];
  const encode = value => Buffer.from(JSON.stringify(value)).toString("base64url");
  await page.context().addCookies([
    { name: `sb-${ref}-auth-token-code-verifier`, value: `base64-${encode("offline-code-verifier-value")}`, url: origin, sameSite: "Lax" },
    { name: "meridian_auth_next", value: encodeURIComponent("/admin/proposals"), url: origin, sameSite: "Lax" },
  ]);
  const response = await page.request.get(`${origin}/auth/callback?code=offline-code`, { maxRedirects: 0 });
  assert.equal(response.status(), 307);
  const location = new URL(response.headers().location);
  assert.equal(location.pathname, "/auth/complete");
  assert.equal(location.searchParams.get("next"), "/admin/proposals");
  const cookies = response.headersArray().filter(header => header.name.toLowerCase() === "set-cookie").map(header => header.value).join("\n");
  assert.match(cookies, new RegExp(`sb-${ref}-auth-token=`));
  await page.goto(location.href);
  await page.waitForURL(`${origin}/admin/proposals`);
  await page.getByRole("heading", { name: "Proposals", exact: true }).waitFor();
  assert.equal((await page.context().cookies()).some(cookie => cookie.name === "meridian_auth_next"), false);
});

test("custom invitation callbacks hand off without consuming the token", async t => {
  const page = await authenticatedPage(t);
  const response = await page.request.get(`${origin}/auth/callback?token_hash=offline-invitation-token&type=invite`, { maxRedirects: 0 });
  assert.equal(response.status(), 307);
  assert.equal(new URL(response.headers().location).pathname, "/invite/offline-invitation-token");
});

test("custom recovery callbacks bind session cookies and require password setup", async t => {
  const page = await authenticatedPage(t);
  const response = await page.request.get(`${origin}/auth/callback?token_hash=offline-recovery-token&type=recovery`, { maxRedirects: 0 });
  assert.equal(response.status(), 307);
  const location = new URL(response.headers().location);
  assert.equal(location.pathname, "/auth/complete");
  assert.equal(location.searchParams.get("next"), "/reset-password");
  assert.ok(response.headersArray().some(header => header.name.toLowerCase() === "set-cookie" && header.value.includes("-auth-token=")));
});

test("enquiry search, detail and local proposal preparation preserve guest provenance and require a recipient", async t => {
  const page = await authenticatedPage(t);
  await page.goto(`${origin}/admin/inquiries`);
  await page.getByRole("heading", { name: "Enquiries", exact: true }).waitFor();
  assert.equal(await page.getByRole("region", { name: "Enquiry results" }).getByRole("link").count(), 25);
  await page.getByRole("navigation", { name: "Enquiry pages" }).getByRole("link", { name: "Next", exact: true }).click();
  await page.waitForURL(/page=2/);
  assert.equal(await page.getByRole("region", { name: "Enquiry results" }).getByRole("link").count(), 3);
  await page.getByRole("textbox", { name: "Search enquiries", exact: true }).fill("Guest contact");
  await page.getByRole("search", { name: "Search enquiries" }).getByRole("button", { name: "Search", exact: true }).click();
  await page.waitForURL(/q=Guest/);
  await page.getByRole("heading", { name: "Guest business", exact: true }).click();
  await page.getByRole("heading", { name: "Client request", exact: true }).waitFor();
  await page.getByText("Internal verification note", { exact: true }).waitFor();
  await page.getByText("Submitted as a guest.", { exact: false }).waitFor();
  await page.getByRole("link", { name: "Create proposal draft", exact: true }).click();
  await page.getByRole("heading", { name: "New proposal", exact: true }).waitFor();
  assert.equal(await page.getByLabel("Title", { exact: true }).inputValue(), "Website proposal");
  assert.equal(await page.getByLabel("Scope", { exact: true }).inputValue(), "Build a booking website.");
  assert.equal(await page.getByLabel("Recipient", { exact: true }).inputValue(), "");
  await page.getByLabel("Recipient", { exact: true }).selectOption({ label: "Client Demo (client@example.invalid)" });
  await page.getByRole("button", { name: "Review draft", exact: true }).click();
  await page.getByRole("region", { name: "Proposal draft review" }).getByRole("status").filter({ hasText: "not saved, issued or sent" }).waitFor();
  await page.getByRole("link", { name: "Guest business", exact: true }).click();
  await page.getByRole("heading", { name: "Guest business", exact: true }).waitFor();
  assert.equal(await page.getByRole("link").filter({ hasText: "Website proposal" }).count(), 0);
});

test("enquiry review updates stay local and keep the recorded status unchanged", async t => {
  const page = await authenticatedPage(t);
  const writes = [];
  page.on("request", request => {
    if (["POST", "PUT", "PATCH", "DELETE"].includes(request.method())) writes.push(request.url());
  });
  await page.goto(`${origin}/admin/inquiries/00000000-0000-4000-8000-000000000300`);
  await page.getByRole("heading", { name: "Prepare a review update", exact: true }).waitFor();
  await page.getByRole("textbox", { name: /Client update/ }).fill("We are reviewing your requirements.");
  await page.getByRole("textbox", { name: /Internal explanation/ }).fill("Confirm scope before preparing a quote.");
  await page.getByRole("textbox", { name: /Reason/ }).fill("scope_review");
  await page.getByRole("textbox", { name: "Next action" }).fill("Schedule a scope discussion.");
  await page.getByRole("button", { name: "Review update", exact: true }).click();
  await page.getByRole("status").filter({ hasText: "local preparation only" }).waitFor();
  assert.equal(await page.getByText("We are reviewing your requirements.", { exact: true }).count(), 1);
  assert.equal(await page.getByText("Schedule a scope discussion.", { exact: true }).count(), 1);
  assert.equal(await page.getByRole("button", { name: "Save review update", exact: true }).isDisabled(), true);
  assert.equal(await page.getByText("new", { exact: true }).count(), 1);
  assert.deepEqual(writes, []);
});

test("enquiry provider failures stay visible and missing source enquiries cannot create drafts", async t => {
  const page = await authenticatedPage(t);
  await page.goto(`${origin}/admin/inquiries?q=provider-unavailable`);
  await page.getByRole("alert").filter({ hasText: "could not be loaded" }).waitFor();
  assert.equal(await page.getByText("No enquiries match this search.", { exact: true }).count(), 0);
  const status = await page.evaluate(async () => (await fetch("/api/admin/proposals", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ title: "Missing source", summary: "", scope: "", deliverables: [], exclusions: [], total_amount: null, currency: "NGN", expires_at: null, owner_kind: "client", owner_id: "00000000-0000-4000-8000-000000000002", inquiry_id: "00000000-0000-4000-8000-000000000999" }) })).status);
  assert.equal(status, 410);
});

test("a client cannot use the Admin proposal endpoint to attach enquiry data", async t => {
  const page = await authenticatedPage(t, "00000000-0000-4000-8000-000000000002");
  const result = await page.request.post(`${origin}/api/admin/proposals`, { data: { inquiry_id: "00000000-0000-4000-8000-000000000300" } });
  assert.equal(result.status(), 403);
});

test("invoice permission failures remain visible and incomplete payment data never displays a payable balance", async t => {
  const page = await authenticatedPage(t, "00000000-0000-4000-8000-000000000002");
  await page.goto(`${origin}/portal/invoices?page=3`);
  await page.getByRole("alert").filter({ hasText: "invoices could not be loaded" }).waitFor();
  assert.equal(await page.getByText("No invoices yet.", { exact: true }).count(), 0);
  await page.goto(`${origin}/portal/invoices/00000000-0000-4000-8000-000000000799`);
  await page.getByRole("heading", { name: "Invoice unavailable", exact: true }).waitFor();
  await page.goto(`${origin}/portal/invoices/00000000-0000-4000-8000-000000000800`);
  await page.getByRole("alert").filter({ hasText: "complete billing details" }).waitFor();
  assert.equal(await page.getByText("Balance due", { exact: true }).count(), 0);
  assert.equal(await page.getByRole("button", { name: /Pay/ }).count(), 0);
});

test("the invoice read API renders issued details and paginated lists while rejecting draft responses",async t=>{
  const page=await authenticatedPage(t,"00000000-0000-4000-8000-000000000002");
  await page.goto(`${origin}/portal/invoices`);
  await page.getByText("OFFLINE-INV-850",{exact:true}).waitFor();
  await page.getByRole("navigation",{name:"Invoice pages"}).getByRole("link",{name:"Next",exact:true}).click();
  await page.getByText("OFFLINE-INV-853",{exact:true}).waitFor();
  assert.equal(await page.getByText("OFFLINE-INV-850",{exact:true}).count(),0);
  await page.goto(`${origin}/portal/invoices/00000000-0000-4000-8000-000000000850`);
  await page.getByRole("heading",{name:"OFFLINE-INV-850",exact:true}).waitFor();
  await page.getByText("Website design",{exact:true}).waitFor();
  await page.getByText("Qty 9007199254740993.01",{exact:true}).waitFor();
  assert.match(await page.locator("main").innerText(),/999\.80/);
  const paymentWrites=[];
  page.on("request",request=>{if(new URL(request.url()).pathname.includes("create_client_payment")||new URL(request.url()).pathname.includes("paystack-initialize"))paymentWrites.push(request.url());});
  const payButton=page.getByRole("button",{name:/Review payment for Invoice OFFLINE-INV-850 balance/});
  await payButton.click();
  await page.getByRole("heading",{name:"Review payment",exact:true}).waitFor();
  await page.getByText("Returning from a payment page does not confirm payment. Meridian will update this balance after settlement is verified.",{exact:true}).waitFor();
  await page.getByText("(999.80 NGN)",{exact:true}).waitFor();
  assert.equal(await page.getByRole("button",{name:"Continue to Paystack unavailable",exact:true}).isDisabled(),true);
  await page.getByRole("link",{name:"Ask Meridian about payment",exact:true}).click();
  await page.getByRole("heading",{name:"Prepare a support request",exact:true}).waitFor();
  assert.equal(await page.getByLabel("Subject",{exact:true}).inputValue(),"Payment question");
  await page.goto(`${origin}/portal/invoices/00000000-0000-4000-8000-000000000850`);
  await page.getByRole("button",{name:/Review payment for Invoice OFFLINE-INV-850 balance/}).click();
  await page.getByRole("heading",{name:"Review payment",exact:true}).waitFor();
  await page.getByRole("button",{name:"Back",exact:true}).click();
  assert.deepEqual(paymentWrites,[]);
  await page.goto(`${origin}/portal/invoices/00000000-0000-4000-8000-000000000852`);
  await page.getByRole("heading",{name:"OFFLINE-INV-852",exact:true}).waitFor();
  await page.getByRole("button",{name:/Review payment for OFFLINE-INV-852 · Discovery/}).click();
  await page.getByText("(250.00 NGN)",{exact:true}).waitFor();
  assert.equal(await page.getByRole("button",{name:"Continue to Paystack unavailable",exact:true}).isDisabled(),true);
  assert.deepEqual(paymentWrites,[]);
  await page.goto(`${origin}/portal/invoices/00000000-0000-4000-8000-000000000851`);
  await page.getByRole("heading",{name:"Invoice unavailable",exact:true}).waitFor();
  assert.equal(await page.getByRole("button",{name:/Review payment/}).count(),0);
});

test("client refund preparation is scoped to an invoice payment and cannot submit", async t => {
  const page = await authenticatedPage(t, "00000000-0000-4000-8000-000000000002"), writes = [];
  page.on("request", request => { if (["POST", "PUT", "PATCH", "DELETE"].includes(request.method())) writes.push(request.url()); });
  await page.goto(`${origin}/portal/payments/invoice/00000000-0000-4000-8000-000000000850`);
  await page.getByRole("link", { name: "Prepare refund request", exact: true }).click();
  await page.getByRole("heading", { name: "Refund request preparation", exact: true }).waitFor();
  await page.getByText("00000000-0000-4000-8000-000000000870", { exact: true }).waitFor();
  await page.getByLabel("Refund request type", { exact: true }).selectOption("partial");
  await page.getByLabel("Requested amount (NGN)", { exact: true }).fill("0.31");
  await page.getByLabel("Reason for request", { exact: true }).fill("The recorded payment appears to include a duplicate charge.");
  await page.getByRole("button", { name: "Review refund request", exact: true }).click();
  await page.getByRole("alert").filter({ hasText: "cannot exceed this recorded payment" }).waitFor();
  await page.getByLabel("Requested amount (NGN)", { exact: true }).fill("0.20");
  await page.getByRole("button", { name: "Review refund request", exact: true }).click();
  await page.getByRole("status").filter({ hasText: "was not saved or sent" }).waitFor();
  await page.getByText("Partial refund request", { exact: true }).waitFor();
  await page.getByText("0.20 NGN", { exact: true }).waitFor();
  const downloadPromise = page.waitForEvent("download");
  await page.getByRole("button", { name: "Download local review copy", exact: true }).click();
  const download = await downloadPromise;
  assert.equal(download.suggestedFilename(), "meridian-refund-request-review.md");
  const stream = await download.createReadStream();
  const chunks = [];
  for await (const chunk of stream) chunks.push(chunk);
  const reviewCopy = Buffer.concat(chunks).toString("utf8");
  assert.match(reviewCopy, /Local draft only/);
  assert.match(reviewCopy, /INV-850/);
  assert.match(reviewCopy, /00000000-0000-4000-8000-000000000870/);
  assert.match(reviewCopy, /\*\*Requested amount:\*\* 0\.20 NGN/);
  assert.match(reviewCopy, /not evidence that funds were returned/);
  assert.equal(await page.getByRole("button", { name: "Submit refund request unavailable", exact: true }).isDisabled(), true);
  await page.getByRole("button", { name: "Edit request", exact: true }).click();
  assert.equal(await page.getByLabel("Requested amount (NGN)", { exact: true }).inputValue(), "0.20");
  await page.getByLabel("Refund request type", { exact: true }).selectOption("full");
  assert.equal(await page.getByLabel("Requested amount (NGN)", { exact: true }).inputValue(), "0.30");
  await page.getByRole("button", { name: "Review refund request", exact: true }).click();
  await page.getByText("Full refund request", { exact: true }).waitFor();
  assert.equal(await page.getByRole("button", { name: "Submit refund request unavailable", exact: true }).isDisabled(), true);
  assert.deepEqual(writes, []);

  const foreign = await page.request.get(`${origin}/portal/payments/refund-request?invoice=00000000-0000-4000-8000-000000000850&payment=00000000-0000-4000-8000-000000000871`);
  if(foreign.status()===404)assert.equal(foreign.status(),404);
  else{assert.equal(foreign.status(),200);assert.match(await foreign.text(),/NEXT_HTTP_ERROR_FALLBACK;404/);}
});

test("commercial navigation and agreement preparation provide review without saving or issuing",async t=>{
  const page=await authenticatedPage(t);const writes=[];
  page.on("request",request=>{if(request.method()==="POST")writes.push(request.url());});
  await page.goto(`${origin}/admin/commercial`);
  await page.getByRole("heading",{name:"Client lifecycle",exact:true}).waitFor();
  assert.equal(await page.getByRole("navigation",{name:"Client lifecycle",exact:true}).getByRole("link").count(),6);
  await page.screenshot({ path: join(screenshotDirectory, "meridian-structure-offline-desktop.png"), fullPage: true });
  await page.goto(`${origin}/admin/proposals/00000000-0000-4000-8000-000000000200`);
  await page.getByRole("link",{name:"Prepare agreement setup",exact:true}).click();
  await page.getByRole("heading",{name:"Prepare agreement",exact:true}).waitFor();
  await page.getByLabel("Agreement title",{exact:true}).fill("Website agreement v2");
  await page.getByLabel("Version label",{exact:true}).fill("2.0");
  await page.getByLabel("Planned document name",{exact:true}).fill("website-agreement.pdf");
  await page.getByRole("button",{name:"Review setup",exact:true}).click();
  await page.getByRole("heading",{name:"Review agreement setup",exact:true}).waitFor();
  await page.getByRole("status").filter({hasText:"has not been saved or issued"}).waitFor();
  assert.equal(await page.getByRole("button",{name:"Save agreement draft",exact:true}).isDisabled(),true);
  await page.getByRole("button",{name:"Edit setup",exact:true}).click();
  assert.equal(await page.getByLabel("Agreement title",{exact:true}).inputValue(),"Website agreement v2");
  assert.deepEqual(writes,[]);
});

test("agreement review connects to honest activation prerequisites and the project workspace",async t=>{
  const page=await authenticatedPage(t);
  await page.goto(`${origin}/admin/agreements`);
  assert.equal(await page.getByRole("region",{name:"Agreement results"}).getByRole("link").count(),25);
  await page.getByRole("navigation",{name:"Agreement pages"}).getByRole("link",{name:"Next",exact:true}).click();
  await page.waitForURL(/page=2/);
  assert.equal(await page.getByRole("region",{name:"Agreement results"}).getByRole("link").count(),3);
  await page.goto(`${origin}/admin/agreements/00000000-0000-4000-8000-000000000900`);
  await page.getByRole("heading",{name:"Website delivery agreement",exact:true}).waitFor();
  await page.getByText("Client response actor recorded",{exact:true}).waitFor();
  await page.getByRole("link",{name:"Review activation readiness",exact:true}).click();
  await page.getByRole("heading",{name:"Activation review",exact:true}).waitFor();
  await page.getByRole("listitem").filter({hasText:"Financial clearance"}).getByText("Needs verification",{exact:true}).waitFor();
  assert.equal(await page.getByRole("button",{name:"Approve activation",exact:true}).isDisabled(),true);
  await page.getByRole("link",{name:"View activation record",exact:true}).click();
  await page.getByRole("heading",{name:"Activation record",exact:true}).waitFor();
  await page.getByText("Launch readiness review",{exact:true}).waitFor();
  await page.getByRole("link",{name:"Open project workspace",exact:true}).click();
  await page.getByRole("heading",{name:"Website delivery",exact:true}).waitFor();
});

test("issued agreement revisions preserve the current version and remain local until review is wired",async t=>{
  const page=await authenticatedPage(t), writes=[];
  page.on("request",request=>{if(["POST","PUT","PATCH","DELETE"].includes(request.method()))writes.push(request.url());});
  await page.goto(`${origin}/admin/agreements/00000000-0000-4000-8000-000000000900`);
  await page.getByRole("heading",{name:"Prepare a revision",exact:true}).waitFor();
  assert.equal(await page.getByText("Current issued version:").count(),1);
  await page.getByLabel("Proposed agreement version",{exact:true}).fill("1.1");
  await page.getByLabel("Client-facing change summary",{exact:true}).fill("Clarifies the revised delivery schedule.");
  await page.getByLabel("Reason for revision",{exact:true}).fill("The client requested a different launch sequence.");
  await page.getByLabel("Internal context",{exact:true}).fill("Confirm the related change request.");
  await page.getByRole("button",{name:"Review revision",exact:true}).click();
  await page.getByRole("status").filter({hasText:"No document was uploaded"}).waitFor();
  await page.getByText("1.1",{exact:true}).waitFor();
  await page.getByRole("button",{name:"Edit preparation",exact:true}).click();
  assert.equal(await page.getByLabel("Proposed agreement version",{exact:true}).inputValue(),"1.1");
  assert.deepEqual(writes,[]);
});

test("proposal change response plan separates client and internal text without saving or reissuing",async t=>{
  const page=await authenticatedPage(t),writes=[];
  page.on("request",request=>{if(["POST","PUT","PATCH","DELETE"].includes(request.method()))writes.push(request.url());});
  await page.goto(`${origin}/admin/proposals/00000000-0000-4000-8000-000000000202`);
  await page.getByRole("heading",{name:"Prepare a response to requested changes",exact:true}).waitFor();
  await page.getByLabel("Verified client request summary",{exact:true}).fill("Client asked to move the launch milestone by two weeks.");
  await page.getByLabel("Proposed scope response",{exact:true}).fill("The schedule moves by two weeks and keeps the existing deliverables.");
  await page.getByLabel("Client-facing response",{exact:true}).fill("We will confirm whether the revised dates are available.");
  await page.getByLabel("Internal rationale",{exact:true}).fill("Check the delivery lead's capacity before changing dates.");
  await page.getByLabel("Next action",{exact:true}).fill("Confirm schedule with the project lead.");
  await page.getByRole("button",{name:"Review response plan",exact:true}).click();
  await page.getByRole("status").filter({hasText:"Nothing was saved, sent, approved or reissued"}).waitFor();
  await page.getByText("Client-facing response",{exact:true}).waitFor();
  await page.getByText("Client asked to move the launch milestone by two weeks.",{exact:true}).waitFor();
  await page.getByText("Check the delivery lead's capacity before changing dates.",{exact:true}).waitFor();
  assert.deepEqual(writes,[]);
});

test("project workspace sections show separate delivery, team, update and document contexts",async t=>{
  const page=await authenticatedPage(t);
  await page.goto(`${origin}/admin/projects/00000000-0000-4000-8000-000000000950`);
  await page.getByRole("heading",{name:"Internal delivery context",exact:true}).waitFor();
  const nav=page.getByRole("navigation",{name:"Project workspace sections",exact:true});
  await nav.getByRole("link",{name:"Delivery",exact:true}).click();
  await page.getByRole("heading",{name:"Milestones",exact:true}).waitFor();
  await page.getByText("Prepare wireframes",{exact:true}).waitFor();
  await nav.getByRole("link",{name:"Team",exact:true}).click();
  await page.getByRole("heading",{name:"Project team",exact:true}).waitFor();
  await page.getByText("Primary PM",{exact:true}).waitFor();
  await nav.getByRole("link",{name:"Updates",exact:true}).click();
  await page.getByRole("heading",{name:"Recent updates",exact:true}).waitFor();
  await page.getByText("Internal planning update",{exact:true}).waitFor();
  await nav.getByRole("link",{name:"Documents",exact:true}).click();
  await page.getByText("Project scope",{exact:true}).waitFor();
  await page.goto(`${origin}/admin/projects/00000000-0000-4000-8000-000000000959?tab=delivery`, { timeout: 30_000 });
  await page.getByRole("alert").filter({hasText:"Delivery plan unavailable"}).waitFor();
});

test("PM cover plan is limited to current references and cannot change project assignments", async t => {
  const page = await authenticatedPage(t), writes = [];
  page.on("request", request => { if (["POST", "PUT", "PATCH", "DELETE"].includes(request.method())) writes.push(request.url()); });
  await page.goto(`${origin}/admin/projects/00000000-0000-4000-8000-000000000950?tab=team`);
  await page.getByRole("heading", { name: "Prepare a PM cover plan", exact: true }).waitFor();
  assert.equal(await page.getByLabel("Proposed primary PM").locator("option").count(), 2);
  await page.getByLabel("Coverage start date").fill("2026-06-10");
  await page.getByLabel("Coverage end date").fill("2026-06-20");
  await page.getByLabel("Coverage rationale").fill("Keep the recorded PM as primary while confirming future backup separately.");
  await page.getByRole("button", { name: "Review PM cover plan", exact: true }).click();
  await page.getByRole("status").filter({ hasText: "no PM assignment changed" }).waitFor();
  await page.getByText(/employment or contractor engagement, department, project scope and current\/future availability still require verification/i).waitFor();
  await page.getByText("Approved leave overlaps this period. Confirm coverage directly; this is not an availability decision.", { exact: true }).waitFor();
  assert.equal((await page.content()).includes("PM-LEAVE-PRIVATE-SECRET"), false);
  assert.equal(await page.getByRole("button", { name: "Save PM assignments unavailable", exact: true }).isDisabled(), true);
  assert.deepEqual(writes, []);
});

test("Admin change response preparation keeps client and internal drafts separate without saving", async t => {
  const page = await authenticatedPage(t), writes = [];
  page.on("request", request => { if (["POST", "PUT", "PATCH", "DELETE"].includes(request.method())) writes.push(request.url()); });
  await page.goto(`${origin}/admin/projects/00000000-0000-4000-8000-000000000950?tab=changes`);
  await page.getByRole("heading", { name: "Add reporting screen", exact: true }).waitFor();
  await page.getByRole("heading", { name: "Previously approved item", exact: true }).waitFor();
  await page.getByRole("heading", { name: "Prepare a client response", exact: true }).waitFor();
  const requestSelect = page.getByRole("combobox").first();
  assert.equal(await requestSelect.locator("option").count(), 1);
  assert.equal(await requestSelect.locator("option").first().innerText(), "Add reporting screen · under_review");
  assert.equal((await page.content()).includes("CHANGE-PRIVATE-SECRET"), false);
  assert.equal((await page.content()).includes("9007199254740999.99"), false);
  await page.getByLabel("Client explanation", { exact: true }).fill("Please share two example report fields so we can review the request.");
  await page.getByLabel("Internal rationale", { exact: true }).fill("The requested output may change estimated work and needs analysis.");
  await page.getByLabel("Next action", { exact: true }).fill("Request sample fields from the client.");
  await page.getByRole("button", { name: "Review response draft", exact: true }).click();
  await page.getByRole("status").filter({ hasText: "No response or delivery decision was saved" }).waitFor();
  assert.equal(await page.getByRole("button", { name: "Save or send response unavailable", exact: true }).isDisabled(), true);
  assert.deepEqual(writes, []);
});

test("new Admin structure does not expose client-accessible records or hide provider failures",async t=>{
  const clientPage=await authenticatedPage(t,"00000000-0000-4000-8000-000000000002");
  assert.equal((await clientPage.request.get(`${origin}/api/admin/proposals?lookup=client`)).status(),403,"the same client session must remain denied at the Admin API");
  for(const path of ["/admin/commercial","/admin/agreements","/admin/agreements/new","/admin/activations/review?agreement=00000000-0000-4000-8000-000000000900","/admin/projects/00000000-0000-4000-8000-000000000950"]){
    const response=await clientPage.request.get(origin+path,{maxRedirects:0});
    if(response.status()===307)assert.equal(new URL(response.headers().location,origin).pathname,"/login");
    else{assert.equal(response.status(),200);assert.match(await response.text(),/NEXT_REDIRECT;replace;\/login/,`client must be redirected away from ${path}`);}
  }
  const page=await authenticatedPage(t);
  await page.goto(`${origin}/admin/agreements/00000000-0000-4000-8000-000000000999`);
  await page.getByRole("alert").filter({hasText:"Agreement unavailable"}).waitFor();
});

test("mobile Admin navigation collapses so the active workspace remains within reach",async t=>{
  const page=await authenticatedPage(t);await page.setViewportSize({width:390,height:844});
  await page.goto(`${origin}/admin/commercial`);
  const heading=page.getByRole("heading",{name:"Client lifecycle",exact:true});await heading.waitFor();
  assert.ok((await heading.boundingBox()).y<700);
  assert.equal(await page.locator("details").evaluate(details=>details.open),false);
  assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),true);
  await page.screenshot({ path: join(screenshotDirectory, "meridian-structure-offline-mobile.png"), fullPage: true });
  await page.getByText("Admin navigation",{exact:true}).click();
  await page.getByRole("navigation",{name:"Commercial",exact:true}).getByRole("link",{name:"Agreements",exact:true}).click();
  await page.getByRole("heading",{name:"Agreements",exact:true}).waitFor();
});

test("client enquiries are paginated and scoped to account or membership without matching-email ownership",async t=>{
  const page=await authenticatedPage(t,"00000000-0000-4000-8000-000000000002");
  await page.goto(`${origin}/portal/enquiries`);
  await page.getByRole("heading",{name:"Enquiries",exact:true}).waitFor();
  assert.equal(await page.getByRole("region",{name:"Enquiries results"}).getByRole("link").count(),25);
  let html=await page.content();for(const secret of ["ENQUIRY-PRIVATE-SECRET","FOREIGN MATCHING EMAIL","REVOKED ORGANIZATION ENQUIRY","PRIVATE-IP"])assert.equal(html.includes(secret),false);
  await page.getByRole("navigation",{name:"Enquiries pages"}).getByRole("link",{name:"Next",exact:true}).click();
  await page.waitForURL(/page=2/);
  assert.equal(await page.getByRole("region",{name:"Enquiries results"}).getByRole("link").count(),3);
  await page.goto(`${origin}/portal/enquiries/00000000-0000-4000-8000-000000001200`);
  await page.getByRole("heading",{name:"Account website enquiry",exact:true}).waitFor();
  await page.getByText("We are reviewing your website request.",{exact:true}).waitFor();
  assert.equal((await page.content()).includes("ENQUIRY-PRIVATE-SECRET"),false);
  await page.screenshot({ path: join(screenshotDirectory, "meridian-portal-enquiry-offline-desktop.png"), fullPage: true });
});

test("enquiry and support preparations retain edits but never submit, notify or claim persistence",async t=>{
  const page=await authenticatedPage(t,"00000000-0000-4000-8000-000000000002");const writes=[];
  page.on("request",request=>{if(request.method()==="POST")writes.push(request.url());});
  await page.goto(`${origin}/portal/enquiries/new`);
  await page.getByLabel("Service or subject",{exact:true}).fill("Booking website");
  await page.getByLabel("Describe your request",{exact:true}).fill("We need a website with appointment booking.");
  await page.getByRole("button",{name:"Review request",exact:true}).click();
  await page.getByRole("alert").filter({hasText:"privacy policy and terms"}).waitFor();
  await page.getByLabel(/I have reviewed the/).check();
  await page.getByRole("button",{name:"Review request",exact:true}).click();
  await page.getByRole("heading",{name:"Review your enquiry",exact:true}).waitFor();
  assert.equal(await page.getByRole("button",{name:"Send enquiry",exact:true}).isDisabled(),true);
  await page.getByRole("status").filter({hasText:"has not been sent or saved"}).waitFor();
  await page.getByRole("button",{name:"Edit request",exact:true}).click();
  assert.equal(await page.getByLabel("Service or subject",{exact:true}).inputValue(),"Booking website");
  await page.goto(`${origin}/portal/support/new?project=00000000-0000-4000-8000-000000000950`);
  await page.getByLabel("Subject",{exact:true}).fill("Kickoff question");
  await page.getByLabel("Describe your request",{exact:true}).fill("Please clarify the proposed kickoff schedule.");
  await page.getByRole("button",{name:"Review request",exact:true}).click();
  await page.getByRole("heading",{name:"Review your support request",exact:true}).waitFor();
  await page.getByText("Project context for this draft",{exact:true}).waitFor();
  await page.getByText("Website delivery",{exact:true}).waitFor();
  assert.equal(await page.getByRole("button",{name:"Send support request",exact:true}).isDisabled(),true);
  assert.deepEqual(writes,[]);
});

test("client AI assistant shows an honest unavailable state and routes to human support preparation", async t => {
  const page = await authenticatedPage(t, "00000000-0000-4000-8000-000000000002"), writes = [];
  page.on("request", request => { if (["POST", "PUT", "PATCH", "DELETE"].includes(request.method())) writes.push(request.url()); });
  await page.goto(`${origin}/portal/assistant`);
  await page.getByRole("heading", { name: "Meridian assistant", exact: true }).waitFor();
  await page.getByRole("heading", { name: "AI responses are unavailable", exact: true }).waitFor();
  await page.getByText("No model request is made from this page.", { exact: false }).waitFor();
  assert.equal(await page.getByRole("navigation", { name: "Portal navigation" }).getByRole("link", { name: "Assistant", exact: true }).getAttribute("aria-current"), "page");
  await page.getByRole("link", { name: "Prepare an AI assistance support request", exact: true }).click();
  await page.waitForURL(/\/portal\/support\/new\?topic=ai_assistance/);
  const subject = page.getByLabel("Subject", { exact: true });
  assert.equal(await subject.inputValue(), "AI assistance");
  await subject.fill("AI assistance with my project plan");
  await page.getByLabel("Describe your request", { exact: true }).fill("Please have a person explain which project milestone is currently awaiting my review.");
  await page.getByRole("button", { name: "Review request", exact: true }).click();
  await page.getByRole("heading", { name: "Review your support request", exact: true }).waitFor();
  await page.getByText("This request has not been sent or saved.", { exact: false }).waitFor();
  assert.equal(await page.getByRole("button", { name: "Send support request", exact: true }).isDisabled(), true);
  assert.deepEqual(writes, []);
});

test("organizations and support expose shared client context without internal routing or foreign organizations",async t=>{
  const page=await authenticatedPage(t,"00000000-0000-4000-8000-000000000002");
  const writes=[];
  page.on("request",request=>{if(["POST","PUT","PATCH","DELETE"].includes(request.method()))writes.push(request.url());});
  await page.goto(`${origin}/portal/organizations`);
  await page.getByRole("heading",{name:"Client Company",exact:true}).click();
  await page.getByRole("heading",{name:"Organization details",exact:true}).waitFor();
  assert.equal(await page.getByRole("link",{name:/Visit organization website/}).getAttribute("href"),"https://example.invalid/");
  assert.equal((await page.content()).includes("FOREIGN ORGANIZATION"),false);
  await page.getByLabel(/^Account email/).fill("New.Member@example.invalid");
  await page.getByLabel(/^Reason for the review/).fill("This teammate needs access to the organization billing workspace.");
  await page.getByRole("button",{name:"Review request",exact:true}).click();
  await page.getByRole("status").filter({hasText:"Nothing was saved or sent"}).waitFor();
  await page.getByText("new.member@example.invalid",{exact:true}).waitFor();
  assert.equal(await page.getByRole("button",{name:"Send request unavailable",exact:true}).isDisabled(),true);
  await page.goto(`${origin}/portal/support`);
  assert.equal(await page.getByRole("region",{name:"Support results"}).getByRole("link").count(),3);
  await page.getByRole("heading",{name:"Delivery question",exact:true}).click();
  await page.getByRole("heading",{name:"Your support request",exact:true}).waitFor();
  const html=await page.content();for(const secret of ["SUPPORT-PRIVATE-SECRET","INTERNAL-TRIAGE","00000000001399","FOREIGN-SUPPORT-SECRET"])assert.equal(html.includes(secret),false);
  await page.getByLabel("Your follow-up",{exact:true}).fill("Could you confirm whether the project lead has reviewed the delivery question?");
  await page.getByRole("button",{name:"Review follow-up",exact:true}).click();
  await page.getByRole("heading",{name:"Review your follow-up",exact:true}).waitFor();
  await page.getByRole("status").filter({hasText:"not sent or saved"}).waitFor();
  assert.equal(await page.getByRole("button",{name:"Send follow-up unavailable",exact:true}).isDisabled(),true);
  await page.goto(`${origin}/portal/support/00000000-0000-4000-8000-000000001304`);
  await page.getByRole("heading",{name:"Closed support case",exact:true}).waitFor();
  await page.getByText("This case is not open for a follow-up",{exact:false}).waitFor();
  assert.equal(await page.getByLabel("Your follow-up",{exact:true}).count(),0);
  assert.deepEqual(writes,[]);
});

test("delivery response preparation requires review and confirmation without changing project completion",async t=>{
  const page=await authenticatedPage(t,"00000000-0000-4000-8000-000000000002");const writes=[];
  page.on("request",request=>{if(request.method()==="POST")writes.push(request.url());});
  await page.goto(`${origin}/portal/projects/00000000-0000-4000-8000-000000000960/review`);
  await page.getByRole("heading",{name:"Review Client delivery",exact:true}).waitFor();
  await page.getByRole("button",{name:"Review response",exact:true}).click();
  await page.getByRole("alert").filter({hasText:"requested changes"}).waitFor();
  await page.getByLabel("Review notes",{exact:true}).fill("Please adjust the spacing on the contact form.");
  await page.getByRole("button",{name:"Review response",exact:true}).click();
  await page.getByRole("status").filter({hasText:"project completion has not changed"}).waitFor();
  assert.equal(await page.getByRole("button",{name:"Send response",exact:true}).isDisabled(),true);
  await page.getByRole("button",{name:"Edit response",exact:true}).click();
  await page.getByRole("radio",{name:"Prepare delivery approval",exact:true}).check();
  const records=page.getByRole("navigation",{name:"Project records for delivery review",exact:true});
  assert.equal(await records.getByRole("link",{name:"Milestones and tasks",exact:true}).getAttribute("href"),"/portal/projects/00000000-0000-4000-8000-000000000960#delivery");
  assert.equal(await records.getByRole("link",{name:"Project updates",exact:true}).getAttribute("href"),"/portal/projects/00000000-0000-4000-8000-000000000960#updates");
  assert.equal(await records.getByRole("link",{name:"Change request history",exact:true}).getAttribute("href"),"/portal/projects/00000000-0000-4000-8000-000000000960#change-requests");
  await page.getByRole("button",{name:"Review response",exact:true}).click();
  await page.getByRole("alert").filter({hasText:"Confirm that you have reviewed"}).waitFor();
  await page.getByLabel(/I have reviewed the delivery/).check();
  await page.getByRole("button",{name:"Review response",exact:true}).click();
  await page.getByRole("alert").filter({hasText:"Review the agreed scope, deliverables, handoff and open items"}).waitFor();
  await page.getByLabel("I reviewed the agreed scope and acceptance criteria").check();
  await page.getByLabel("I reviewed the delivered work and client-facing files").check();
  await page.getByLabel("I reviewed the required handoff materials or steps").check();
  await page.getByLabel("I checked for open change requests or issues").check();
  await page.getByRole("button",{name:"Review response",exact:true}).click();
  await page.getByRole("heading",{name:"Review your response",exact:true}).waitFor();
  assert.deepEqual(writes,[]);
  await page.goto(`${origin}/portal/projects/00000000-0000-4000-8000-000000000950`);
  await page.getByText("Client-facing task",{exact:true}).waitFor();
  await page.getByRole("heading",{name:"Latest updates",exact:true}).waitFor();
  assert.equal(await page.locator("#delivery").count(),1);assert.equal(await page.locator("#updates").count(),1);assert.equal(await page.locator("#change-requests").count(),1);
  await page.getByText("The discovery session is complete. We are preparing the first design review.",{exact:true}).waitFor();
  assert.equal(await page.getByText("Internal planning update",{exact:true}).count(),0);
  await page.getByRole("heading",{name:"Your change requests",exact:true}).waitFor();
  await page.getByRole("heading",{name:"Add reporting screen",exact:true}).waitFor();
  await page.getByText("Under review",{exact:true}).waitFor();
  await page.getByText("Meridian is reviewing the scope, cost and timing for this request.",{exact:true}).waitFor();
  assert.equal((await page.content()).includes("CHANGE-PRIVATE-SECRET"),false);
  assert.equal((await page.content()).includes("9007199254740999.99"),false);
  const html=await page.content();assert.equal(html.includes("UNCLASSIFIED-TASK-SECRET"),false);assert.equal(await page.getByText("Prepare wireframes",{exact:true}).count(),0);
});

test("project update read failure is shown as unavailable instead of an empty history",async t=>{
  const page=await authenticatedPage(t,"00000000-0000-4000-8000-000000000002");
  await page.goto(`${origin}/portal/projects/00000000-0000-4000-8000-000000000966`);
  await page.getByRole("heading",{name:"Update history error fixture",exact:true}).waitFor();
  await page.getByRole("heading",{name:"Project updates unavailable",exact:true}).waitFor();
  assert.equal(await page.getByText("No client-visible project updates have been recorded yet.",{exact:true}).count(),0);
});

test("project change request preparation reviews scope, cost and timing without submitting",async t=>{
  const page=await authenticatedPage(t,"00000000-0000-4000-8000-000000000002");const writes=[];
  page.on("request",request=>{if(["POST","PUT","PATCH","DELETE"].includes(request.method()))writes.push(request.url());});
  await page.goto(`${origin}/portal/projects/00000000-0000-4000-8000-000000000960/change-request`);
  await page.getByRole("heading",{name:"Request a change",exact:true}).waitFor();
  await page.getByRole("heading",{name:"Prepare a change request",exact:true}).waitFor();
  await page.getByLabel("Request title",{exact:true}).fill("Add reporting screen");
  await page.getByLabel("What would you like changed?",{exact:true}).fill("Please add a reporting screen with a downloadable summary.");
  await page.getByLabel("Why is this change needed?",{exact:true}).fill("Our operations team needs the extra report.");
  await page.getByLabel("Scope",{exact:true}).selectOption("may_change");
  await page.getByLabel("Cost",{exact:true}).selectOption("unknown");
  await page.getByLabel("Timing",{exact:true}).selectOption("may_change");
  await page.getByRole("button",{name:"Review request",exact:true}).click();
  await page.getByRole("heading",{name:"Review your request",exact:true}).waitFor();
  await page.getByText("May change",{exact:true}).first().waitFor();
  await page.getByRole("status").filter({hasText:"has not been submitted or saved"}).waitFor();
  assert.equal(await page.getByRole("button",{name:"Submit change request unavailable",exact:true}).isDisabled(),true);
  await page.getByRole("button",{name:"Edit request",exact:true}).click();
  assert.equal(await page.getByLabel("Request title",{exact:true}).inputValue(),"Add reporting screen");
  assert.equal(await page.getByLabel("Cost",{exact:true}).inputValue(),"unknown");
  assert.deepEqual(writes,[]);
});

test("closed review stages and unexpected foreign provider rows fail safely",async t=>{
  const page=await authenticatedPage(t,"00000000-0000-4000-8000-000000000002");
  await page.goto(`${origin}/portal/projects/00000000-0000-4000-8000-000000000950/review`);
  await page.getByRole("heading",{name:"Delivery review is not open",exact:true}).waitFor();
  assert.equal(await page.getByRole("button",{name:"Review response",exact:true}).count(),0);
  await page.goto(`${origin}/portal/enquiries/00000000-0000-4000-8000-000000001299`);
  await page.getByRole("alert").filter({hasText:"Enquiry unavailable"}).waitFor();
  assert.equal((await page.content()).includes("FOREIGN-ENQUIRY-SECRET"),false);
  await page.goto(`${origin}/portal/organizations/00000000-0000-4000-8000-000000001101`);
  assert.equal((await page.content()).includes("PRIVATE LEGAL NAME"),false);
});

test("mobile portal navigation reaches new workspaces and Escape returns keyboard focus",async t=>{
  const page=await authenticatedPage(t,"00000000-0000-4000-8000-000000000002");await page.setViewportSize({width:390,height:844});
  await page.goto(`${origin}/portal/enquiries`);
  await page.getByRole("button",{name:"Open navigation",exact:true}).click();
  await page.getByRole("navigation",{name:"Mobile portal navigation",exact:true}).getByRole("link",{name:"Support",exact:true}).click();
  await page.getByRole("heading",{name:"Support",exact:true}).waitFor();
  assert.equal(await page.getByRole("button",{name:"Open navigation",exact:true}).getAttribute("aria-expanded"),"false");
  await page.screenshot({ path: join(screenshotDirectory, "meridian-portal-support-offline-mobile.png"), fullPage: true });
  await page.getByRole("button",{name:"Open navigation",exact:true}).click();await page.keyboard.press("Escape");
  assert.equal(await page.getByRole("button",{name:"Open navigation",exact:true}).evaluate(button=>document.activeElement===button),true);
  assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),true);
});

test("account details and preferences prepare changes without changing saved values or sending writes", async t => {
  const page = await authenticatedPage(t, "00000000-0000-4000-8000-000000000002"), writes = [];
  page.on("request", request => { if (["POST", "PATCH", "PUT", "DELETE"].includes(request.method())) writes.push(request.url()); });
  await page.goto(`${origin}/portal/profile`);
  await page.getByRole("navigation", { name: "Account settings" }).getByRole("link", { name: "Prepare profile changes" }).click();
  assert.equal(await page.getByLabel("Full name", { exact: true }).inputValue(), "Client Demo");
  await page.getByLabel("Full name", { exact: true }).fill("Prepared Client Name");
  await page.getByLabel("Username", { exact: true }).fill("bad username");
  await page.getByRole("button", { name: "Review changes", exact: true }).click();
  await page.getByRole("alert").filter({ hasText: "letters, numbers or underscores" }).waitFor();
  await page.getByLabel("Username", { exact: true }).fill("prepared_client");
  await page.getByRole("button", { name: "Review changes", exact: true }).click();
  await page.getByRole("status").filter({ hasText: "have not been saved" }).waitFor();
  assert.equal(await page.getByRole("button", { name: "Save changes", exact: true }).isDisabled(), true);
  await page.screenshot({ path: join(screenshotDirectory, "meridian-account-review-offline-desktop.png"), fullPage: true });
  await page.getByRole("button", { name: "Edit changes", exact: true }).click();
  assert.equal(await page.getByLabel("Full name", { exact: true }).inputValue(), "Prepared Client Name");
  await page.reload();
  assert.equal(await page.getByLabel("Full name", { exact: true }).inputValue(), "Client Demo");
  await page.goto(`${origin}/portal/profile/preferences`);
  assert.equal(await page.getByLabel("In-app updates", { exact: true }).inputValue(), "true");
  assert.equal(await page.getByLabel("Email updates", { exact: true }).inputValue(), "false");
  await page.getByLabel("In-app updates", { exact: true }).selectOption("false");
  await page.getByLabel("Email updates", { exact: true }).selectOption("true");
  await page.getByRole("button", { name: "Review changes", exact: true }).click();
  await page.getByRole("status").filter({ hasText: "notification delivery are unchanged" }).waitFor();
  assert.equal(await page.getByRole("button", { name: "Save changes", exact: true }).isDisabled(), true);
  assert.equal((await page.content()).includes("PREFERENCES-SECRET"), false);
  assert.deepEqual(writes, []);
});

test("unavailable preference reads do not render an editable default or report success", async t => {
  const page = await authenticatedPage(t, "00000000-0000-4000-8000-000000000005");
  await page.goto(`${origin}/portal/profile/preferences`);
  await page.getByRole("alert").filter({ hasText: "Preferences unavailable" }).waitFor();
  assert.equal(await page.getByLabel("Email updates", { exact: true }).count(), 0);
  assert.equal(await page.getByRole("button", { name: "Save changes", exact: true }).count(), 0);
  const other = await authenticatedPage(t, "00000000-0000-4000-8000-000000000004");
  await other.goto(`${origin}/portal/profile/preferences`);
  await other.getByText("No saved preferences were returned.", { exact: false }).waitFor();
  assert.equal(await other.getByLabel("Email updates", { exact: true }).inputValue(), "");
  assert.equal(await other.getByLabel("In-app updates", { exact: true }).inputValue(), "");
});

test("call preparation validates time zones and keeps preferred times distinct from reservations", async t => {
  const page = await authenticatedPage(t, "00000000-0000-4000-8000-000000000002"), writes = [];
  page.on("request", request => { if (request.method() !== "GET") writes.push(request.url()); });
  await page.goto(`${origin}/portal/bookings/new`);
  await page.getByLabel("Time zone", { exact: true }).waitFor();
  const detectedTimezone = await page.evaluate(() => Intl.DateTimeFormat().resolvedOptions().timeZone);
  await page.waitForFunction(expected => document.querySelector('input[aria-describedby="timezone-help"]')?.value === expected, detectedTimezone);
  const date = new Date(Date.now() + 7 * 86400000).toISOString().slice(0, 10);
  await page.getByLabel("Preferred date", { exact: true }).fill(date);
  await page.getByLabel("Preferred time", { exact: true }).selectOption("afternoon");
  await page.getByLabel("Time zone", { exact: true }).fill("Not/AZone");
  await page.getByLabel("What would you like to discuss?", { exact: true }).fill("Discuss the scope of our booking website.");
  await page.getByRole("button", { name: "Review call request", exact: true }).click();
  await page.getByRole("alert").filter({ hasText: "valid time zone" }).waitFor();
  await page.getByLabel("Time zone", { exact: true }).fill("Africa/Lagos");
  await page.getByRole("button", { name: "Review call request", exact: true }).click();
  await page.getByRole("status").filter({ hasText: "no time has been reserved" }).waitFor();
  assert.equal(await page.getByRole("button", { name: "Send call request", exact: true }).isDisabled(), true);
  await page.getByRole("button", { name: "Edit request", exact: true }).click();
  assert.equal(await page.getByLabel("Preferred date", { exact: true }).inputValue(), date);
  assert.deepEqual(writes, []);
});

test("booking lists and details are bounded, account-owned and separate guest requests from matching email", async t => {
  const page = await authenticatedPage(t, "00000000-0000-4000-8000-000000000002");
  await page.goto(`${origin}/portal/bookings`);
  assert.equal(await page.getByRole("region", { name: "Your bookings" }).getByRole("link").count(), 25);
  await page.getByText("Scheduled 13 Jun 2030 (UTC)", { exact: true }).waitFor();
  const html = await page.content();
  for (const secret of ["BOOKING-NOTES-SECRET", "BOOKING-REFERENCE-SECRET", "BOOKING-IP-SECRET", "GUEST BOOKING SECRET", "FOREIGN BOOKING SECRET"]) assert.equal(html.includes(secret), false);
  await page.getByRole("navigation", { name: "Booking pages" }).getByRole("link", { name: "Next", exact: true }).click();
  await page.waitForURL(/page=2/);
  assert.equal(await page.getByRole("region", { name: "Your bookings" }).getByRole("link").count(), 3);
  await page.goto(`${origin}/portal/bookings/00000000-0000-4000-8000-000000001500`);
  await page.getByText("14 June 2030 at 10:00 UTC", { exact: false }).waitFor();
  await page.getByRole("link", { name: "View meetings", exact: true }).waitFor();
  for (const suffix of ["1599", "1598", "1597"]) {
    await page.goto(`${origin}/portal/bookings/00000000-0000-4000-8000-${suffix.padStart(12, "0")}`);
    await page.getByRole("alert").filter({ hasText: "Booking unavailable" }).waitFor();
  }
  await page.goto(`${origin}/portal/bookings?page=3`);
  await page.getByRole("alert").filter({ hasText: "Bookings unavailable" }).waitFor();
  assert.equal(await page.getByText("No bookings on this page", { exact: true }).count(), 0);
  await page.goto(`${origin}/portal/bookings/00000000-0000-4000-8000-000000001502`);
  assert.equal((await page.content()).includes("GUEST BOOKING SECRET"), false);
});

test("shared documents use account, organization or project scope and expose only client record details", async t => {
  const page = await authenticatedPage(t, "00000000-0000-4000-8000-000000000002");
  await page.goto(`${origin}/portal/documents`);
  const documentRows=page.getByRole("region", { name: "Shared documents" }).getByRole("link");
  await documentRows.first().waitFor();
  assert.equal(await documentRows.count(), 25);
  for (const title of ["Account handover", "Project shared scope", "Company shared document"]) await page.getByRole("heading", { name: title, exact: true }).waitFor();
  let html = await page.content();
  for (const secret of ["DOCUMENT-STORAGE-SECRET", "DOCUMENT-METADATA-SECRET", "FOREIGN DOCUMENT", "REVOKED ORGANIZATION DOCUMENT", "INTERNAL DOCUMENT SECRET", "DRAFT DOCUMENT SECRET"]) assert.equal(html.includes(secret), false);
  await page.getByRole("navigation", { name: "Document pages" }).getByRole("link", { name: "Next", exact: true }).click();
  await page.waitForURL(/page=2/);
  assert.equal(await page.getByRole("region", { name: "Shared documents" }).getByRole("link").count(), 3);
  await page.goto(`${origin}/portal/documents/00000000-0000-4000-8000-000000001400`);
  await page.getByRole("heading", { name: "Current document record", exact: true }).waitFor();
  await page.getByText("MS-HO-OFFLINE", { exact: true }).waitFor();
  await page.screenshot({ path: join(screenshotDirectory, "meridian-document-offline-desktop.png"), fullPage: true });
  html = await page.content();
  assert.equal(html.includes("DOCUMENT-STORAGE-SECRET"), false);
  assert.equal(await page.getByRole("button", { name: "Accept", exact: true }).count(), 0);
  for (const suffix of ["1499", "1498"]) {
    await page.goto(`${origin}/portal/documents/00000000-0000-4000-8000-${suffix.padStart(12, "0")}`);
    await page.getByRole("alert").filter({ hasText: "Document unavailable" }).waitFor();
  }
  await page.goto(`${origin}/portal/documents?page=3`);
  await page.getByRole("alert").filter({ hasText: "Documents unavailable" }).waitFor();
  assert.equal(await page.getByText("No documents on this page", { exact: true }).count(), 0);
});

test("file opening recovers from transport, malformed and unsafe responses without bypassing the file gateway", async t => {
  const page = await authenticatedPage(t, "00000000-0000-4000-8000-000000000002");
  let calls = 0; const bodies = [];
  await page.route("**/functions/v1/meridian-file-url", async route => {
    calls++; bodies.push(route.request().postDataJSON());
    if (calls === 1) return route.abort("failed");
    if (calls === 2) return route.fulfill({ status: 200, contentType: "application/json", body: "invalid json" });
    return route.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify({ signed_url: calls === 3 ? "javascript:alert(1)" : `${process.env.NEXT_PUBLIC_SUPABASE_URL}/storage/v1/object/sign/offline-file?token=offline-test` }) });
  });
  await page.goto(`${origin}/portal/documents/00000000-0000-4000-8000-000000001400`);
  await page.getByRole("button", { name: "Open", exact: true }).click();
  for (let attempt = 0; attempt < 3; attempt++) {
    await page.getByRole("alert").filter({ hasText: "could not open this file" }).waitFor();
    await page.getByRole("button", { name: "Try again", exact: true }).click();
  }
  await page.getByRole("link", { name: "open the file in a new tab", exact: true }).waitFor();
  assert.equal(await page.getByRole("alert").filter({ hasText: "could not open this file" }).count(), 0);
  assert.equal(calls, 4);
  assert.deepEqual(bodies, Array.from({ length: 4 }, () => ({ document_id: "00000000-0000-4000-8000-000000001400", download: false })));
});

test("unverified generic document and acknowledgement APIs cannot read or mutate records", async t => {
  const page = await authenticatedPage(t);
  const versionId = "00000000-0000-4000-8000-000000001400";
  const cases = [
    page.request.get(`${origin}/api/documents`),
    page.request.post(`${origin}/api/documents`, { data: { title: "Unverified upload" } }),
    page.request.get(`${origin}/api/documents/${versionId}/versions`),
    page.request.post(`${origin}/api/documents/${versionId}/versions`, { data: { version_number: 99 } }),
    page.request.post(`${origin}/api/resources/acknowledge`, { data: { resource_id: "00000000-0000-4000-8000-000000003500", version: 99 } }),
  ];
  const responses = await Promise.all(cases);
  for (const response of responses) {
    assert.equal(response.status(), 410);
    assert.match(response.headers()["cache-control"] || "", /no-store/);
  }
});

test("generic content publishing stays unavailable until versioned approval and audit are verified", async t => {
  const admin = await authenticatedPage(t);
  const response = await admin.request.post(`${origin}/api/admin/content/publish`, { data: { resource: "blog", id: "00000000-0000-4000-8000-000000000700", status: "published" } });
  assert.equal(response.status(), 410);
  assert.match(response.headers()["cache-control"] || "", /no-store/);
  const client = await authenticatedPage(t, "00000000-0000-4000-8000-000000000002");
  assert.equal((await client.request.post(`${origin}/api/admin/content/publish`, { data: { resource: "blog", id: "00000000-0000-4000-8000-000000000700", status: "published" } })).status(), 403);
});

test("mobile account and call screens remain reachable and fit a narrow viewport", async t => {
  const page = await authenticatedPage(t, "00000000-0000-4000-8000-000000000002");
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto(`${origin}/portal/profile`);
  await page.getByRole("link", { name: "Notification preferences", exact: true }).click();
  await page.getByLabel("Email updates", { exact: true }).waitFor();
  assert.equal(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), true);
  await page.getByRole("button", { name: "Open navigation", exact: true }).click();
  await page.getByRole("navigation", { name: "Mobile portal navigation" }).getByRole("link", { name: "Bookings", exact: true }).click();
  await page.getByRole("link", { name: "Prepare a call request", exact: true }).click();
  await page.getByLabel("Preferred date", { exact: true }).waitFor();
  assert.equal(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), true);
  await page.screenshot({ path: join(screenshotDirectory, "meridian-call-request-offline-mobile.png"), fullPage: true });
});

test("conversation inbox and message history are bounded and keep deleted or internal content private", async t => {
  const page = await authenticatedPage(t, "00000000-0000-4000-8000-000000000002");
  await page.goto(`${origin}/portal/messages`);
  assert.equal(await page.getByRole("region", { name: "Your conversations" }).getByRole("link").count(), 25);
  await page.getByRole("navigation", { name: "Conversation pages" }).getByRole("link", { name: "Next", exact: true }).click();
  await page.waitForURL(/page=2/);
  assert.equal(await page.getByRole("region", { name: "Your conversations" }).getByRole("link").count(), 3);
  await page.getByRole("heading", { name: "Website project conversation", exact: true }).click();
  await page.getByRole("heading", { name: "Latest messages", exact: true }).waitFor();
  assert.equal(await page.getByRole("region", { name: "Conversation messages" }).getByRole("article").count(), 50);
  await page.getByText("Latest project reply", { exact: true }).waitFor();
  await page.getByText("This message was removed.", { exact: true }).waitFor();
  assert.equal(await page.getByText("Earliest project note", { exact: true }).count(), 0);
  const html = await page.content();
  for (const secret of ["DELETED-CONTENT-SECRET", "INTERNAL-MESSAGE-SECRET", "MESSAGE-PARENT-SECRET", "THREAD-ACTOR-SECRET", "THREAD-ROUTING-SECRET"]) assert.equal(html.includes(secret), false);
  await page.getByRole("navigation", { name: "Message history pages" }).getByRole("link", { name: "Older messages", exact: true }).click();
  await page.getByRole("heading", { name: "Earlier messages", exact: true }).waitFor();
  assert.equal(await page.getByRole("region", { name: "Conversation messages" }).getByRole("article").count(), 3);
  await page.getByText("Earliest project note", { exact: true }).waitFor();
  assert.equal(await page.getByLabel("Message Meridian", { exact: true }).count(), 0);
  await page.goto(`${origin}/portal/messages/00000000-0000-4000-8000-000000001701`);
  await page.getByText("Replies are not available for this conversation.", { exact: false }).waitFor();
  assert.equal(await page.getByRole("button", { name: "Send message", exact: true }).count(), 0);
});

test("project message links filter conversations to the verified project scope", async t => {
  const page = await authenticatedPage(t, "00000000-0000-4000-8000-000000000002");
  await page.goto(`${origin}/portal/messages?project=00000000-0000-4000-8000-000000000950`);
  await page.getByRole("heading", { name: "Project messages", exact: true }).waitFor();
  const results = page.getByRole("region", { name: "Your conversations" });
  assert.equal(await results.getByRole("link").count(), 1);
  await page.getByRole("link", { name: /Website project conversation/ }).waitFor();
  assert.equal(await page.getByRole("link", { name: /Account conversation/ }).count(), 0);
  await page.goto(`${origin}/portal/messages?project=00000000-0000-4000-8000-000000000965`);
  await page.getByRole("heading", { name: "Conversations unavailable", exact: true }).waitFor();
  assert.equal((await page.content()).includes("FOREIGN-PROJECT-THREAD-SECRET"), false);
});

test("conversation membership, organization and history failures never expose private threads or empty success", async t => {
  const page = await authenticatedPage(t, "00000000-0000-4000-8000-000000000002");
  for (const suffix of [1702,1703,1704,1705]) {
    await page.goto(`${origin}/portal/messages/00000000-0000-4000-8000-${String(suffix).padStart(12, "0")}`);
    assert.equal(await page.getByRole("button", { name: "Send message", exact: true }).count(), 0);
    const html = await page.content();
    for (const secret of ["REVOKED-ORG-THREAD-SECRET", "INTERNAL-THREAD-SECRET", "LEFT-THREAD-SECRET", "FOREIGN-PROJECT-THREAD-SECRET"]) assert.equal(html.includes(secret), false);
  }
  for (const suffix of [1799,1798,1797]) {
    await page.goto(`${origin}/portal/messages/00000000-0000-4000-8000-${String(suffix).padStart(12, "0")}`);
    await page.getByRole("alert").filter({ hasText: "Conversation unavailable" }).waitFor();
    assert.equal((await page.content()).includes("FOREIGN-MESSAGE-SECRET"), false);
    assert.equal(await page.getByRole("button", { name: "Send message", exact: true }).count(), 0);
  }
  await page.goto(`${origin}/portal/messages?page=3`);
  await page.getByRole("alert").filter({ hasText: "Conversations unavailable" }).waitFor();
  assert.equal(await page.getByText("No conversations on this page", { exact: true }).count(), 0);
  const other = await authenticatedPage(t, "00000000-0000-4000-8000-000000000004");
  await other.goto(`${origin}/portal/messages`);
  await other.getByRole("alert").filter({ hasText: "Conversations unavailable" }).waitFor();
});

test("portal replies stay in local review until message and notification persistence are verified", async t => {
  const page = await authenticatedPage(t, "00000000-0000-4000-8000-000000000002"), writes = [];
  page.on("request", request => { if (["POST", "PUT", "PATCH", "DELETE"].includes(request.method())) writes.push(request.url()); });
  await page.goto(`${origin}/portal/messages/00000000-0000-4000-8000-000000001700`);
  await page.getByLabel("Message Meridian", { exact: true }).fill(" Please clarify the handover date. ");
  await page.getByRole("button", { name: "Review message", exact: true }).click();
  await page.getByRole("heading", { name: "Review your message", exact: true }).waitFor();
  await page.getByRole("status").filter({ hasText: "not sent or saved" }).waitFor();
  assert.equal(await page.getByRole("button", { name: "Send message unavailable", exact: true }).isDisabled(), true);
  assert.equal(await page.getByText("Please clarify the handover date.", { exact: true }).count(), 1);
  await page.getByRole("button", { name: "Edit message", exact: true }).click();
  assert.equal(await page.getByLabel("Message Meridian", { exact: true }).inputValue(), " Please clarify the handover date. ");
  assert.deepEqual(writes, []);
});

test("notification list, unread filter and details preserve read state and only link to safe Portal destinations", async t => {
  const page = await authenticatedPage(t, "00000000-0000-4000-8000-000000000002"), writes = [];
  page.on("request", request => { if (["POST","PATCH","DELETE","PUT"].includes(request.method())) writes.push(request.url()); });
  await page.goto(`${origin}/portal/notifications`);
  const updateRows=page.getByRole("region", { name: "Account updates" }).getByRole("link");
  await updateRows.first().waitFor();
  assert.equal(await updateRows.count(), 25);
  await page.getByRole("navigation", { name: "Notification pages" }).getByRole("link", { name: "Next", exact: true }).click();
  await page.waitForURL(/page=2/);
  assert.equal(await page.getByRole("region", { name: "Account updates" }).getByRole("link").count(), 3);
  for (const secret of ["FOREIGN-NOTIFICATION-SECRET","DISMISSED-NOTIFICATION-SECRET","NOTIFICATION-ENTITY-SECRET"]) assert.equal((await page.content()).includes(secret), false);
  await page.getByRole("heading", { name: "Project update", exact: true }).click();
  assert.equal(await page.getByRole("link", { name: "Open related workspace", exact: true }).getAttribute("href"), "/portal/projects/00000000-0000-4000-8000-000000000950");
  assert.equal(await page.getByRole("button", { name: "Mark as read", exact: true }).isDisabled(), true);
  await page.screenshot({ path: join(screenshotDirectory, "meridian-notification-offline-desktop.png"), fullPage: true });
  await page.goto(`${origin}/portal/notifications/00000000-0000-4000-8000-000000001801`);
  await page.getByText("Urgent · Unread", { exact: false }).waitFor();
  assert.equal(await page.getByRole("link", { name: "Open related workspace", exact: true }).count(), 0);
  assert.equal((await page.content()).includes("javascript:alert"), false);
  await page.goto(`${origin}/portal/notifications?view=unread`);
  await page.getByRole("navigation", { name: "Notification pages" }).getByRole("link", { name: "Next", exact: true }).click();
  await page.waitForURL(/view=unread&page=2/);
  assert.equal(await page.getByRole("region", { name: "Account updates" }).getByRole("link").count(), 2);
  assert.equal(await page.getByRole("heading", { name: "Project update", exact: true }).count(), 0);
  assert.deepEqual(writes, []);
});

test("Admin record details show only safe notification, audit, catalog and grant fields without mutating them", async t => {
  const page = await authenticatedPage(t), writes = [];
  page.on("request", request => { if (["POST", "PUT", "PATCH", "DELETE"].includes(request.method())) writes.push(request.url()); });
  await page.goto(`${origin}/admin/notifications/00000000-0000-4000-8000-000000004100`);
  await page.getByRole("heading", { name: "Admin delivery update", exact: true }).waitFor();
  await page.getByText(/does not prove email or push delivery/).waitFor();
  assert.equal((await page.content()).includes("ADMIN-NOTIFICATION-PRIVATE-ENTITY"), false);
  await page.goto(`${origin}/admin/audit-log/00000000-0000-4000-8000-000000004101`);
  await page.getByRole("heading", { name: "project.updated", exact: true }).waitFor();
  await page.getByText(/omits private before\/after payloads/).waitFor();
  for (const secret of ["AUDIT-BEFORE-SECRET", "AUDIT-AFTER-SECRET", "AUDIT-IP-SECRET", "AUDIT-SESSION-SECRET"]) assert.equal((await page.content()).includes(secret), false);
  await page.goto(`${origin}/admin/permissions/catalog/projects.edit`);
  await page.getByRole("heading", { name: "Edit projects", exact: true }).waitFor();
  await page.getByText(/does not grant access/).waitFor();
  assert.equal((await page.content()).includes("PERMISSION-PRIVATE-SECRET"), false);
  await page.getByRole("link", { name: "Prepare a request for this permission", exact: true }).click();
  await page.getByRole("heading", { name: "Request a permission", exact: true }).waitFor();
  assert.equal(await page.getByLabel("Permission key").inputValue(), "projects.edit");
  await page.goto(`${origin}/admin/permissions/grants/00000000-0000-4000-8000-000000004102`);
  await page.getByRole("heading", { name: "projects.edit", exact: true }).waitFor();
  await page.getByText("Recorded; effectiveness unverified", { exact: true }).waitFor();
  await page.getByLabel("Reason for proposed revocation", { exact: true }).fill("The temporary project assignment ended and access should be reviewed.");
  await page.getByRole("button", { name: "Review revocation", exact: true }).click();
  await page.getByRole("status").filter({ hasText: "grant was not revoked, access did not change" }).waitFor();
  assert.equal(await page.getByRole("button", { name: "Record revocation unavailable", exact: true }).isDisabled(), true);
  assert.equal((await page.content()).includes("GRANT-PRIVATE-SECRET"), false);
  assert.deepEqual(writes, []);
});

test("Admin governance lists use bounded pages and safe record projections", async t => {
  const page = await authenticatedPage(t), writes = [];
  page.on("request", request => {
    if (["POST", "PUT", "PATCH", "DELETE"].includes(request.method())) writes.push(request.url());
  });
  const cases = [
    ["/admin/notifications", "Project update", "notifications", "NOTIFICATION-ENTITY-SECRET"],
    ["/admin/audit-log", "project.updated", "audit_log", "AUDIT-BEFORE-SECRET"],
    ["/admin/permissions", "projects.edit", "permission_requests", "PERMISSION-REQUEST-PRIVATE-SECRET"],
    ["/admin/permissions/catalog", "Edit projects", "permissions", "PERMISSION-PRIVATE-SECRET"],
    ["/admin/permissions/grants", "projects.edit", "permission_grants", "GRANT-PRIVATE-SECRET"],
  ];
  for (const [path, title, table, forbidden] of cases) {
    await page.goto(`${origin}${path}`);
    await page.getByRole("heading", { name: title, exact: true }).waitFor();
    assert.equal(await page.getByRole("region", { name: `${table === "audit_log" ? "Audit log" : table === "permissions" ? "Permission catalog" : table === "permission_requests" ? "Permission requests" : table === "permission_grants" ? "Permission grant records" : "Notifications"} records` }).count(), 1);
    assert.equal((await page.content()).includes(forbidden), false, `${table} should omit private fields`);
  }
  await page.goto(`${origin}/admin/notifications`);
  const readiness=page.getByRole("region",{name:"Notification delivery readiness"});
  await readiness.getByRole("heading",{name:"Email delivery readiness",exact:true}).waitFor();
  await readiness.getByText("Successful delivery, retries and provider idempotency are not proven by these settings.",{exact:true}).waitFor();
  const queue=page.getByRole("region",{name:"Notification delivery queue"});
  await queue.getByRole("heading",{name:"Delivery queue",exact:true}).waitFor();
  await queue.getByText("pending",{exact:true}).first().waitFor();
  await queue.getByText("Provider outcome may be unknown. Check Resend before any retry.",{exact:true}).waitFor();
  for(const secret of ["DELIVERY-PROVIDER-SECRET","DELIVERY-ERROR-SECRET","DELIVERY-METADATA-SECRET","DELIVERY-EMAIL-SECRET"])assert.equal((await page.content()).includes(secret),false);
  assert.deepEqual(writes, []);
});

test("Admin settings review lists keys without values and reports read failures", async t => {
  const page = await authenticatedPage(t), writes = [];
  page.on("request", request => {
    if (["POST", "PUT", "PATCH", "DELETE"].includes(request.method())) writes.push(request.url());
  });
  await page.goto(`${origin}/admin/settings`);
  await page.getByRole("heading", { name: "Settings", exact: true }).waitFor();
  await page.getByRole("rowheader", { name: "ai.provider", exact: true }).waitFor();
  await page.getByRole("rowheader", { name: "mailer.api_key", exact: true }).waitFor();
  assert.equal((await page.content()).includes("SETTING-VALUE-SECRET"), false);
  assert.equal((await page.content()).includes("MAILER-SECRET-VALUE"), false);
  assert.equal(await page.getByRole("navigation", { name: "Settings pages" }).getByText("Page 1 · Up to 50 records").count(), 1);
  await page.goto(`${origin}/admin/settings?page=2`);
  await page.getByRole("alert").filter({ hasText: "Records could not be loaded" }).waitFor();
  assert.equal((await page.content()).includes("SETTING-VALUE-SECRET"), false);
  assert.deepEqual(writes, []);
});

test("Admin legal review exposes the supplied indemnification draft without publishing or recording acceptance", async t => {
  const page = await authenticatedPage(t), writes = [];
  page.on("request", request => { if (["POST", "PUT", "PATCH", "DELETE"].includes(request.method())) writes.push(request.url()); });
  await page.goto(`${origin}/admin/legal`);
  await page.getByRole("heading", { name: "Legal document review", exact: true }).waitFor();
  await page.getByRole("heading", { name: "Both documents are unapproved drafts", exact: true }).waitFor();
  await page.getByText(/You agree to indemnify and hold Meridian Solutions harmless/).waitFor();
  await page.getByText(/not presented as an active promise/).waitFor();
  await page.getByLabel("Review the indemnity and liability limits together, including scope, exclusions, caps and applicable law.", { exact: true }).selectOption("ready_for_counsel");
  await page.getByLabel("Have counsel define which third-party claims and losses the indemnity covers, and check how client-provided content, misuse and breach are treated.", { exact: true }).selectOption("business_detail_needed");
  await page.getByLabel("Have counsel review notice, cooperation, defense control, settlement consent and how the clause interacts with Meridian's own acts and liability limits.", { exact: true }).selectOption("ready_for_counsel");
  await page.getByLabel("Review hosting, email, payment, anti-abuse and AI providers, international transfers and any processor terms.", { exact: true }).selectOption("business_detail_needed");
  await page.getByRole("button", { name: "Review checklist", exact: true }).click();
  await page.getByRole("status").filter({ hasText: "No legal status, publication or acceptance changed" }).waitFor();
  assert.equal(await page.getByText("Terms · Ready for qualified counsel", { exact: true }).count(), 2);
  await page.getByText("Terms · Meridian details needed", { exact: true }).waitFor();
  await page.getByText("Privacy · Meridian details needed", { exact: true }).waitFor();
  const downloadPromise = page.waitForEvent("download");
  await page.getByRole("button", { name: "Download unapproved counsel review copy", exact: true }).click();
  const download = await downloadPromise;
  assert.equal(download.suggestedFilename(), "meridian-terms-privacy-counsel-review.md");
  const stream = await download.createReadStream();
  const chunks = [];
  for await (const chunk of stream) chunks.push(chunk);
  const reviewCopy = Buffer.concat(chunks).toString("utf8");
  assert.match(reviewCopy, /Supplied indemnification draft for counsel review/);
  assert.match(reviewCopy, /Terms template, section 14/);
  assert.match(reviewCopy, /> You agree to indemnify and hold Meridian Solutions harmless/);
  assert.match(reviewCopy, /not approved or effective terms/);
  assert.equal(await page.getByRole("button", { name: "Approve or publish unavailable", exact: true }).isDisabled(), true);
  assert.deepEqual(writes, []);
  const clientPage = await authenticatedPage(t, "00000000-0000-4000-8000-000000000002");
  const denied = await clientPage.request.get(`${origin}/admin/legal`, { maxRedirects: 0 });
  if(denied.status()===307)assert.equal(new URL(denied.headers().location, origin).pathname, "/login");
  else{assert.equal(denied.status(),200);assert.match(await denied.text(),/NEXT_REDIRECT;replace;\/login/);}
});

test("Admin SEO review shows stored metadata separately from redirect execution", async t => {
  const page = await authenticatedPage(t), writes = [];
  page.on("request", request => {
    if (["POST", "PUT", "PATCH", "DELETE"].includes(request.method())) writes.push(request.url());
  });
  await page.goto(`${origin}/admin/seo`);
  await page.getByRole("heading", { name: "SEO review", exact: true }).waitFor();
  await page.getByRole("rowheader", { name: "/services/custom-software-development", exact: true }).waitFor();
  await page.getByRole("rowheader", { name: "/legacy-services", exact: true }).waitFor();
  await page.getByText("Redirect execution and dynamic metadata consumption are separate acceptance items.").waitFor();
  for (const secret of ["SEO-METADATA-PRIVATE-SECRET", "SEO-REDIRECT-PRIVATE-SECRET"]) assert.equal((await page.content()).includes(secret), false);
  await page.goto(`${origin}/admin/seo?page=2`);
  await page.getByRole("alert").filter({ hasText: "SEO metadata is unavailable" }).waitFor();
  await page.getByText("No redirect records were returned for this page.", { exact: true }).waitFor();
  assert.deepEqual(writes, []);
});

test("Admin CMS registers stay read only and omit private fixture fields", async t => {
  const page = await authenticatedPage(t), writes = [];
  page.on("request", request => {
    if (["POST", "PUT", "PATCH", "DELETE"].includes(request.method())) writes.push(request.url());
  });
  const pages = [
    ["/admin/faqs", "FAQs", "How do project reviews work?", "Prepare an FAQ draft", "FAQ-PRIVATE-SECRET"],
    ["/admin/blog", "Blog", "Planning a useful client portal", "Prepare article draft", "BLOG-PRIVATE-BODY-SECRET"],
    ["/admin/services", "Services", "Custom workflow systems", "Prepare service draft", "SERVICE-PRIVATE-SECRET"],
    ["/admin/portfolio", "Portfolio", "Clinic booking concept", "Prepare portfolio entry", "PORTFOLIO-PRIVATE-CLIENT-SECRET"],
    ["/admin/team", "Team", "Ada Example", "Prepare public profile", "TEAM-HR-PRIVATE-SECRET"],
    ["/admin/testimonials", "Testimonials", "A client", "Prepare testimonial", "TESTIMONIAL-CONSENT-SECRET"],
  ];
  for (const [path, heading, record, action, secret] of pages) {
    await page.goto(`${origin}${path}`);
    await page.getByRole("heading", { name: heading, exact: true }).waitFor();
    await page.getByText(record, { exact: true }).waitFor();
    await page.getByRole("link", { name: action, exact: true }).waitFor();
    assert.equal((await page.content()).includes(secret), false, `${heading} should not render private fixture data`);
  }
  await page.goto(`${origin}/admin/faqs?page=2`);
  await page.getByRole("alert").filter({ hasText: "Records could not be loaded" }).waitFor();
  assert.deepEqual(writes, []);
});

test("employee and contractor lifecycle reviews stay local and preserve their distinct checkpoints", async t => {
  const page = await authenticatedPage(t), writes = [];
  page.on("request", request => { if (["POST", "PUT", "PATCH", "DELETE"].includes(request.method())) writes.push(request.url()); });
  await page.goto(`${origin}/admin/hr/employees/00000000-0000-4000-8000-000000003300`);
  await page.getByRole("heading", { name: "EMP-001", exact: true }).waitFor();
  assert.equal((await page.content()).includes("HR-PAYROLL-SECRET"), false);
  assert.equal(await page.getByLabel("Review stage").inputValue(), "active");
  await page.getByLabel("Current role and department reviewed").check();
  await page.getByRole("button", { name: "Review checklist", exact: true }).click();
  await page.getByRole("status").filter({ hasText: "no checklist evidence was saved, and no employment status or access changed" }).waitFor();
  await page.getByText("Employment review preparation", { exact: true }).waitFor();
  assert.equal(await page.getByRole("button", { name: "Record review unavailable", exact: true }).isDisabled(), true);
  await page.getByRole("button", { name: "Edit preparation", exact: true }).click();
  assert.equal(await page.getByLabel("Review stage").inputValue(), "active");
  assert.equal(await page.getByLabel("Current role and department reviewed").isChecked(), true);
  await page.getByLabel("Review period", { exact: true }).fill("2026 H1");
  await page.getByLabel("Planned discussion date", { exact: true }).fill("2026-06-15");
  await page.getByLabel("Highlights to discuss", { exact: true }).fill("Completed the assigned client handover milestones.");
  await page.getByLabel("Growth goals", { exact: true }).fill("Improve estimation for cross-team delivery work.");
  await page.getByLabel("Support needed", { exact: true }).fill("Reserve weekly mentoring time with the delivery lead.");
  await page.getByLabel("Next review date", { exact: true }).fill("2026-12-15");
  await page.getByRole("button", { name: "Review discussion plan", exact: true }).click();
  await page.getByRole("status").filter({ hasText: "has not been saved or shared" }).waitFor();
  await page.getByText("Improve estimation for cross-team delivery work.", { exact: true }).waitFor();
  assert.equal(await page.getByRole("button", { name: "Save review unavailable", exact: true }).isDisabled(), true);
  await page.getByRole("button", { name: "Edit preparation", exact: true }).click();
  assert.equal(await page.getByLabel("Review period", { exact: true }).inputValue(), "2026 H1");

  await page.goto(`${origin}/admin/hr/employees/00000000-0000-4000-8000-000000003327`);
  await page.getByRole("heading", { name: "EMP-028", exact: true }).waitFor();
  assert.equal(await page.getByLabel("Review stage").inputValue(), "");
  await page.getByRole("button", { name: "Review checklist", exact: true }).click();
  await page.getByRole("alert").filter({ hasText: "Choose the lifecycle stage you want to prepare" }).waitFor();
  assert.equal(await page.getByRole("checkbox").count(), 0);
  await page.getByLabel("Review stage").selectOption("start");
  await page.getByLabel("Employment terms and start date reviewed").check();
  await page.getByRole("button", { name: "Review checklist", exact: true }).click();
  await page.getByText("Onboarding preparation", { exact: true }).waitFor();

  await page.goto(`${origin}/admin/hr/contractors/00000000-0000-4000-8000-000000003400`);
  await page.getByRole("heading", { name: "Contractor engagement", exact: true }).waitFor();
  assert.equal(await page.getByRole("heading", { name: "Performance review preparation", exact: true }).count(), 0);
  assert.equal((await page.content()).includes("CONTRACTOR-FINANCE-SECRET"), false);
  await page.getByLabel("Review stage").selectOption("exit");
  await page.getByLabel("Access revocation requested through the authorized workflow").check();
  await page.getByLabel("Final payment and closeout routed to the finance workflow").check();
  await page.getByRole("button", { name: "Review checklist", exact: true }).click();
  await page.getByRole("status").filter({ hasText: "no checklist evidence was saved" }).waitFor();
  await page.getByText("Engagement close preparation", { exact: true }).waitFor();
  assert.equal(await page.getByRole("button", { name: "Record review unavailable", exact: true }).isDisabled(), true);
  assert.deepEqual(writes, []);
});

test("Admin finance keeps decimal values exact and separates query failures from empty sections", async t => {
  const page = await authenticatedPage(t), writes = [];
  page.on("request", request => { if (["POST", "PUT", "PATCH", "DELETE"].includes(request.method())) writes.push(request.url()); });
  await page.goto(`${origin}/admin/finance`);
  await page.getByRole("heading", { name: "Financial operations", exact: true }).waitFor();
  await page.getByText("NGN 9,007,199,254,740,993.01", { exact: false }).waitFor();
  assert.equal((await page.content()).includes("FINANCE-REFERENCE-SECRET"), false);
  await page.getByRole("alert").filter({ hasText: "Refund queue unavailable" }).waitFor();
  await page.getByText("Exact amount unavailable", { exact: false }).waitFor();
  await page.getByText("USD 12.50", { exact: false }).waitFor();
  assert.equal(await page.getByText("No records were returned for this section.", { exact: true }).count(), 0);
  assert.deepEqual(writes, []);
  const genericFinanceRead = await page.request.get(`${origin}/api/admin/finance?table=refunds`);
  assert.equal(genericFinanceRead.status(), 410);
  const genericFinanceWrite = await page.request.post(`${origin}/api/admin/finance`, { data: { table: "refunds", payload: { status: "approved" } } });
  assert.equal(genericFinanceWrite.status(), 410);
  for (const resource of ["finance", "refunds", "expenses", "adjustments", "taxRecords"]) {
    const read = await page.request.get(`${origin}/api/admin/resources/${resource}`);
    assert.equal(read.status(), 410);
    assert.match(read.headers()["cache-control"] || "", /no-store/);
    assert.equal((await page.request.post(`${origin}/api/admin/resources/${resource}`, { data: { status: "approved" } })).status(), 410);
    assert.equal((await page.request.patch(`${origin}/api/admin/resources/${resource}?id=00000000-0000-4000-8000-000000000001`, { data: { status: "approved" } })).status(), 410);
    assert.equal((await page.request.delete(`${origin}/api/admin/resources/${resource}?id=00000000-0000-4000-8000-000000000001`)).status(), 410);
  }
  for (const table of ["invoices", "expenses", "financial_adjustments", "refunds"]) {
    const response = await page.request.post(`${origin}/api/admin/workflows`, { data: { table, id: "00000000-0000-4000-8000-000000000001", status: "approved" } });
    assert.equal(response.status(), 410);
  }
  const client = await authenticatedPage(t, "00000000-0000-4000-8000-000000000002");
  assert.equal((await client.request.get(`${origin}/api/admin/resources/refunds`)).status(), 403);
  assert.equal((await client.request.post(`${origin}/api/admin/workflows`, { data: { table: "refunds", id: "00000000-0000-4000-8000-000000000001", status: "approved" } })).status(), 403);
});

test("unverified project, HR, AI, communication and notification routes stay gated", async t => {
  const admin = await authenticatedPage(t);
  const checks = [
    ["/api/admin/projects", "GET"], ["/api/admin/projects", "POST"], ["/api/admin/projects", "PATCH"],
    ["/api/admin/support", "GET"], ["/api/admin/support", "POST"], ["/api/admin/support", "PATCH"],
    ["/api/admin/commercial?table=agreements", "GET"],
    ["/api/admin/resources/services", "GET"], ["/api/admin/resources/services", "POST"], ["/api/admin/resources/services?id=00000000-0000-4000-8000-000000000001", "PATCH"],
    ["/api/admin/ai/settings", "GET"], ["/api/admin/ai/settings", "PATCH"],
    ["/api/admin/ai/alerts", "GET"], ["/api/admin/ai/alerts", "PATCH"],
    ["/api/admin/project-ops", "GET"], ["/api/admin/project-ops", "POST"],
    ["/api/admin/project-ops", "PATCH"], ["/api/admin/project-ops", "DELETE"],
    ["/api/admin/tasks", "POST"], ["/api/admin/tasks", "PATCH"],
    ["/api/admin/hr", "GET"], ["/api/admin/hr", "POST"], ["/api/admin/hr", "PATCH"],
    ["/api/communications", "GET"], ["/api/communications", "POST"], ["/api/communications", "PATCH"], ["/api/communications", "DELETE"],
    ["/api/communications/membership", "POST"], ["/api/communications/membership", "DELETE"],
    ["/api/meetings/invite", "POST"], ["/api/notifications", "GET"], ["/api/notifications", "PATCH"],
    ["/api/notifications/preferences", "GET"], ["/api/notifications/preferences", "PATCH"], ["/api/ai/escalate", "POST"],
  ];
  for (const [path, method] of checks) {
    const response = await admin.request.fetch(`${origin}${path}`, { method, data: method === "GET" ? undefined : { id: "00000000-0000-4000-8000-000000000001" } });
    assert.equal(response.status(), 410, `${method} ${path}`);
    assert.match(response.headers()["cache-control"] || "", /no-store/);
  }
  for (const response of [
    await admin.request.post(`${origin}/api/admin/commercial`, { data: { table: "agreements", payload: { title: "Prepared agreement" } } }),
    await admin.request.patch(`${origin}/api/admin/commercial`, { data: { table: "agreements", id: "00000000-0000-4000-8000-000000000001", fields: { title: "Prepared agreement" } } }),
    await admin.request.post(`${origin}/api/admin/workflows`, { data: { table: "projects", id: "00000000-0000-4000-8000-000000000001", status: "planning" } }),
  ]) {
    assert.equal(response.status(), 410);
    assert.match(response.headers()["cache-control"] || "", /no-store/);
  }
  const client = await authenticatedPage(t, "00000000-0000-4000-8000-000000000002");
  assert.equal((await client.request.get(`${origin}/api/admin/projects`)).status(), 403);
  assert.equal((await client.request.post(`${origin}/api/admin/commercial`, { data: { table: "agreements" } })).status(), 403);
  assert.equal((await client.request.get(`${origin}/api/admin/resources/services`)).status(), 403);
  assert.equal((await client.request.get(`${origin}/api/admin/ai/settings`)).status(), 403);
  assert.equal((await client.request.post(`${origin}/api/admin/hr`, { data: { table: "employee_records" } })).status(), 403);
});

test("Admin payment register shows recorded data and processing gaps without settlement or writes", async t => {
  const page = await authenticatedPage(t), writes = [];
  page.on("request", request => { if (["POST", "PUT", "PATCH", "DELETE"].includes(request.method())) writes.push(request.url()); });
  await page.goto(`${origin}/admin/payments`);
  await page.getByRole("heading", { name: "Payment records", exact: true }).waitFor();
  await page.getByRole("heading", { name: "Payment processing is not connected", exact: true }).waitFor();
  const readiness = page.getByRole("region", { name: "Paystack integration gates" });
  await readiness.getByRole("heading", { name: "1. Authorize and initialize checkout", exact: true }).waitFor();
  await readiness.getByRole("heading", { name: "2. Verify signed Paystack events", exact: true }).waitFor();
  await readiness.getByRole("heading", { name: "3. Settle once and issue one receipt", exact: true }).waitFor();
  await readiness.getByRole("heading", { name: "4. Process refunds and adjustments safely", exact: true }).waitFor();
  await readiness.getByRole("heading", { name: "5. Reconcile provider settlement evidence", exact: true }).waitFor();
  await readiness.getByRole("heading", { name: "6. Produce traceable tax and finance reports", exact: true }).waitFor();
  await readiness.getByRole("heading", { name: "7. Pass sandbox and staging acceptance", exact: true }).waitFor();
  await readiness.getByText("The server-only Paystack initialize/verify client and HMAC/payment-match policies have local mock or policy tests.", { exact: false }).waitFor();
  await readiness.getByText("Route not connected", { exact: true }).waitFor();
  assert.equal(await readiness.getByText("Not implemented", { exact: true }).count(), 5);
  assert.equal(await readiness.getByText("Not run", { exact: true }).count(), 1);
  await page.getByText("Server credential: Not configured", { exact: true }).waitFor();
  await page.getByText("NGN 9,007,199,254,740,993.01", { exact: true }).waitFor();
  await page.getByText("Provider: paystack", { exact: true }).waitFor();
  await page.getByRole("link", { name: "Review payment record", exact: true }).first().click();
  await page.getByRole("heading", { name: "Recorded payment details", exact: true }).waitFor();
  await page.getByText("success", { exact: true }).waitFor();
  await page.getByText("This screen shows recorded application fields only.", { exact: false }).waitFor();
  const html = await page.content();
  for (const secret of ["FINANCE-REFERENCE-SECRET", "PAYMENT-METADATA-SECRET", "PRIVATE-FAILURE"]) assert.equal(html.includes(secret), false);
  assert.deepEqual(writes, []);
  await page.goto(`${origin}/admin/payments?page=2`);
  await page.getByRole("alert").filter({ hasText: "this is not an empty register" }).waitFor();
  assert.deepEqual(writes, []);
  const clientPage = await authenticatedPage(t, "00000000-0000-4000-8000-000000000002");
  await clientPage.goto(`${origin}/admin/payments`);
  assert.equal(await clientPage.getByRole("region", { name: "Payment records" }).count(), 0);
  await clientPage.goto(`${origin}/admin/payments/00000000-0000-4000-8000-000000000880`);
  await clientPage.getByText("Finance view permission is required to review payment records.", { exact: true }).waitFor();
});

test("Admin refund register shows review context but cannot approve, process or expose provider evidence", async t => {
  const page = await authenticatedPage(t), writes = [];
  page.on("request", request => { if (["POST", "PUT", "PATCH", "DELETE"].includes(request.method())) writes.push(request.url()); });
  await page.goto(`${origin}/admin/refunds`);
  await page.getByRole("heading", { name: "Refund requests", exact: true }).waitFor();
  await page.getByRole("heading", { name: "Refund processing is not connected", exact: true }).waitFor();
  await page.getByText("NGN 2,500.00", { exact: true }).waitFor();
  await page.getByText("Duplicate charge review", { exact: true }).waitFor();
  const html = await page.content();
  for (const secret of ["REFUND-REQUESTER-SECRET", "REFUND-APPROVER-SECRET", "REFUND-PROVIDER-SECRET"]) assert.equal(html.includes(secret), false);
  await page.goto(`${origin}/admin/refunds?page=2`);
  await page.getByRole("alert").filter({ hasText: "this is not an empty queue" }).waitFor();
  assert.deepEqual(writes, []);
  const clientPage = await authenticatedPage(t, "00000000-0000-4000-8000-000000000002");
  await clientPage.goto(`${origin}/admin/refunds`);
  assert.equal(await clientPage.getByRole("region", { name: "Refund request records" }).count(), 0);
});

test("Admin refund detail allows local reasoned recommendation only", async t => {
  const page = await authenticatedPage(t), writes = [];
  page.on("request", request => { if (["POST", "PUT", "PATCH", "DELETE"].includes(request.method())) writes.push(request.url()); });
  await page.goto(`${origin}/admin/refunds`);
  await page.getByRole("link", { name: "Review request details", exact: true }).click();
  await page.getByRole("heading", { name: "Refund request", exact: true }).waitFor();
  await page.getByText("NGN 2,500.00", { exact: true }).waitFor();
  await page.getByText("Duplicate charge review", { exact: true }).waitFor();
  let html = await page.content();
  for (const secret of ["REFUND-REQUESTER-SECRET", "REFUND-APPROVER-SECRET", "REFUND-PROVIDER-SECRET"]) assert.equal(html.includes(secret), false);
  await page.getByLabel("Recommend approval", { exact: false }).check();
  await page.getByLabel("Internal rationale", { exact: true }).fill("The payment evidence needs a duplicate-charge review before any refund step.");
  await page.getByRole("button", { name: "Review recommendation", exact: true }).click();
  await page.getByRole("status").filter({ hasText: "No approval, decline, provider call" }).waitFor();
  assert.equal(await page.getByRole("button", { name: "Record decision unavailable", exact: true }).isDisabled(), true);
  const downloadPromise = page.waitForEvent("download");
  await page.getByRole("button", { name: "Download local review copy", exact: true }).click();
  const download = await downloadPromise;
  assert.equal(download.suggestedFilename(), "refund-recommendation-00000000-0000-4000-8000-000000000883.md");
  const stream = await download.createReadStream();
  const chunks = [];
  for await (const chunk of stream) chunks.push(chunk);
  const reviewCopy = Buffer.concat(chunks).toString("utf8");
  assert.match(reviewCopy, /Status: local preparation only/);
  assert.match(reviewCopy, /NGN 2,500\.00/);
  assert.match(reviewCopy, /The payment evidence needs a duplicate-charge review/);
  assert.match(reviewCopy, /not a recorded decision, provider instruction, refund confirmation/);
  assert.deepEqual(writes, []);

  const clientPage = await authenticatedPage(t, "00000000-0000-4000-8000-000000000002");
  await clientPage.goto(`${origin}/admin/refunds/00000000-0000-4000-8000-000000000883`);
  await clientPage.getByRole("heading", { name: "Permission required", exact: true }).waitFor();
  html = await clientPage.content();
  assert.equal(html.includes("Duplicate charge review"), false);

  const viewerPage = await authenticatedPage(t, "00000000-0000-4000-8000-000000000003");
  await viewerPage.goto(`${origin}/admin/refunds/00000000-0000-4000-8000-000000000883`);
  await viewerPage.getByRole("heading", { name: "Refund recommendation preparation unavailable", exact: true }).waitFor();
  await viewerPage.getByText("Finance management permission is required", { exact: false }).waitFor();
  assert.equal(await viewerPage.getByRole("button", { name: "Review recommendation", exact: true }).count(), 0);
});

test("Admin reconciliation preparation captures an investigation plan without resolving or exposing provider evidence", async t => {
  const page = await authenticatedPage(t), writes = [];
  page.on("request", request => { if (["POST", "PUT", "PATCH", "DELETE"].includes(request.method())) writes.push(request.url()); });
  await page.goto(`${origin}/admin/reconciliation`);
  await page.getByRole("heading", { name: "Payment reconciliation", exact: true }).waitFor();
  const html = await page.content();
  for (const secret of ["RECON-EVENT-PRIVATE-SECRET", "RECON-INTERNAL-SECRET", "RECON-ACTOR-SECRET", "9007199254740993.01"]) assert.equal(html.includes(secret), false);
  await page.getByLabel("Internal rationale", { exact: true }).fill("The event and payment facts need a controlled exact comparison.");
  await page.getByLabel("Next action", { exact: true }).fill("Compare the signed event to the server-side payment attempt.");
  await page.getByRole("button", { name: "Review investigation plan", exact: true }).click();
  await page.getByRole("status").filter({ hasText: "No reconciliation or payment state changed" }).waitFor();
  assert.equal(await page.getByRole("button", { name: "Save investigation unavailable", exact: true }).isDisabled(), true);
  assert.deepEqual(writes, []);
  const clientPage = await authenticatedPage(t, "00000000-0000-4000-8000-000000000002");
  await clientPage.goto(`${origin}/admin/reconciliation`);
  assert.equal(await clientPage.getByRole("heading", { name: "Prepare an investigation plan", exact: true }).count(), 0);
});

test("Admin expense and adjustment registers preserve evidence boundaries and send no writes", async t => {
  const page = await authenticatedPage(t), writes = [];
  page.on("request", request => { if (["POST", "PUT", "PATCH", "DELETE"].includes(request.method())) writes.push(request.url()); });
  await page.goto(`${origin}/admin/expenses`);
  await page.getByRole("heading", { name: "Expense records", exact: true }).waitFor();
  await page.getByText("Monthly hosting renewal", { exact: true }).waitFor();
  await page.getByText("Exact amount unavailable", { exact: true }).waitFor();
  let html = await page.content();
  for (const secret of ["EXPENSE-SUBMITTER-SECRET", "EXPENSE-APPROVER-SECRET"]) assert.equal(html.includes(secret), false);
  await page.goto(`${origin}/admin/expenses?page=2`);
  await page.getByRole("alert").filter({ hasText: "this is not an empty register" }).waitFor();

  await page.goto(`${origin}/admin/adjustments`);
  await page.getByRole("heading", { name: "Financial adjustments", exact: true }).waitFor();
  await page.getByText("Corrected invoice balance", { exact: true }).waitFor();
  await page.getByText("USD 12.50", { exact: true }).waitFor();
  html = await page.content();
  for (const secret of ["ADJUSTMENT-REQUESTER-SECRET", "ADJUSTMENT-APPROVER-SECRET"]) assert.equal(html.includes(secret), false);
  await page.goto(`${origin}/admin/adjustments?page=2`);
  await page.getByRole("alert").filter({ hasText: "this is not an empty register" }).waitFor();
  assert.deepEqual(writes, []);
});

test("Admin tax register omits amounts without currency and does not imply tax rate units", async t => {
  const page = await authenticatedPage(t), writes = [];
  page.on("request", request => { if (["POST", "PUT", "PATCH", "DELETE"].includes(request.method())) writes.push(request.url()); });
  await page.goto(`${origin}/admin/tax`);
  await page.getByRole("heading", { name: "Tax records", exact: true }).waitFor();
  await page.getByRole("heading", { name: "Tax totals and rate meaning are not verified", exact: true }).waitFor();
  await page.getByText("0.0750", { exact: true }).waitFor();
  assert.equal(await page.getByText("75.00", { exact: true }).count(), 0);
  assert.equal(await page.getByText("1000.00", { exact: true }).count(), 0);
  assert.equal((await page.content()).includes("TAX-PRIVATE-SECRET"), false);
  await page.goto(`${origin}/admin/tax?page=2`);
  await page.getByRole("alert").filter({ hasText: "this is not an empty register" }).waitFor();
  assert.deepEqual(writes, []);
  const clientPage = await authenticatedPage(t, "00000000-0000-4000-8000-000000000002");
  await clientPage.goto(`${origin}/admin/tax`);
  assert.equal(await clientPage.getByRole("region", { name: "Tax records" }).count(), 0);
});

test("Admin invoice views preserve decimal strings and distinguish query errors from empty histories", async t => {
  const page = await authenticatedPage(t), writes = [];
  page.on("request", request => { if (["POST", "PUT", "PATCH", "DELETE"].includes(request.method())) writes.push(request.url()); });
  await page.goto(`${origin}/admin/invoices`);
  await page.getByRole("heading", { name: "Invoices", exact: true }).waitFor();
  await page.getByText("OFFLINE-ADMIN-INVOICE-1", { exact: true }).waitFor();
  assert.equal(await page.getByRole("region", { name: "Invoice records" }).getByRole("link").count(), 50);
  await page.getByRole("navigation", { name: "Admin invoice pages" }).getByRole("link", { name: "Next", exact: true }).click();
  await page.waitForURL(/page=2/);
  await page.getByText("OFFLINE-ADMIN-INVOICE-51", { exact: true }).waitFor();
  assert.equal(await page.getByRole("region", { name: "Invoice records" }).getByRole("link").count(), 3);
  assert.equal(await page.getByRole("navigation", { name: "Admin invoice pages" }).getByRole("link", { name: "Next", exact: true }).count(), 0);
  await page.goto(`${origin}/admin/invoices?page=3`);
  await page.getByRole("alert").filter({ hasText: "this is not an empty list" }).waitFor();
  assert.equal(await page.getByText("No invoices were returned for this page.", { exact: true }).count(), 0);
  await page.goto(`${origin}/admin/invoices/00000000-0000-4000-8000-000000000800`);
  await page.getByRole("heading", { name: "OFFLINE-DEPENDENCY", exact: true }).waitFor();
  await page.getByText("NGN 9,007,199,254,740,993.01", { exact: false }).waitFor();
  await page.getByText("No payment records were returned for this invoice.", { exact: true }).waitFor();
  await page.getByText("No issued receipt was returned for this invoice.", { exact: true }).waitFor();
  assert.equal((await page.content()).includes("PAYMENT-METADATA-SECRET"), false);
  await page.goto(`${origin}/admin/invoices/00000000-0000-4000-8000-000000000801`);
  await page.getByRole("heading", { name: "OFFLINE-CHILD-ERROR", exact: true }).waitFor();
  await page.getByRole("alert").filter({ hasText: "Payment records unavailable" }).waitFor();
  await page.getByRole("alert").filter({ hasText: "Receipt records unavailable" }).waitFor();
  assert.equal(await page.getByText("No payment records were returned for this invoice.", { exact: true }).count(), 0);
  assert.equal(await page.getByText("No issued receipt was returned for this invoice.", { exact: true }).count(), 0);
  await page.goto(`${origin}/admin/invoices/00000000-0000-4000-8000-000000000802`);
  await page.getByRole("heading", { name: "OFFLINE-DRAFT-INVOICE", exact: true }).waitFor();
  await page.getByRole("region", { name: "Invoice action readiness" }).getByRole("heading", { name: "Invoice issuing and document generation are unavailable", exact: true }).waitFor();
  assert.equal(await page.getByRole("button", { name: "Issue invoice", exact: true }).count(), 0);
  assert.equal(await page.getByRole("button", { name: "Generate invoice", exact: true }).count(), 0);
  await page.getByText("Offline design milestone", { exact: true }).waitFor();
  await page.getByText("NGN 3,000.00", { exact: true }).waitFor();
  assert.equal((await page.content()).includes("INVOICE-ITEM-PRIVATE-SECRET"), false);
  const retiredGeneration = await page.request.post(`${origin}/api/admin/invoices/00000000-0000-4000-8000-000000000802/generate`);
  assert.equal(retiredGeneration.status(), 410);
  assert.deepEqual(writes, []);

  const reader = await authenticatedPage(t, "00000000-0000-4000-8000-000000000003");
  await reader.goto(`${origin}/admin/invoices`);
  await reader.getByText("OFFLINE-ADMIN-INVOICE-1", { exact: true }).waitFor();
  await reader.goto(`${origin}/admin/invoices/00000000-0000-4000-8000-000000000800`);
  await reader.getByRole("heading", { name: "OFFLINE-DEPENDENCY", exact: true }).waitFor();
  assert.equal(await reader.getByRole("button", { name: "Issue invoice", exact: true }).count(), 0);
});

test("failed or foreign notification reads do not masquerade as a caught-up inbox", async t => {
  const page = await authenticatedPage(t, "00000000-0000-4000-8000-000000000002");
  await page.goto(`${origin}/portal/notifications?page=3`);
  await page.getByRole("alert").filter({ hasText: "Notifications unavailable" }).waitFor();
  assert.equal(await page.getByText("No updates on this page", { exact: true }).count(), 0);
  for (const suffix of [1899,1898]) {
    await page.goto(`${origin}/portal/notifications/00000000-0000-4000-8000-${String(suffix).padStart(12, "0")}`);
    await page.getByRole("alert").filter({ hasText: "Notification unavailable" }).waitFor();
    assert.equal((await page.content()).includes("FOREIGN-UPDATE-SECRET"), false);
    assert.equal((await page.content()).includes("DISMISSED-UPDATE-SECRET"), false);
  }
});

test("mobile communication and notification navigation remains usable without horizontal overflow", async t => {
  const page = await authenticatedPage(t, "00000000-0000-4000-8000-000000000002");
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto(`${origin}/portal/messages/00000000-0000-4000-8000-000000001700?page=2`);
  await page.getByRole("heading", { name: "Earlier messages", exact: true }).waitFor();
  assert.equal(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), true);
  await page.screenshot({ path: join(screenshotDirectory, "meridian-thread-offline-mobile.png"), fullPage: true });
  await page.getByRole("button", { name: "Open navigation", exact: true }).click();
  await page.getByRole("navigation", { name: "Mobile portal navigation" }).getByRole("link", { name: "Notifications", exact: false }).click();
  await page.getByRole("heading", { name: "Notifications", exact: true }).waitFor();
  assert.equal(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), true);
});

test("Portal navigation renders its page while the unread notification badge request is still pending", async t => {
  const page = await authenticatedPage(t, "00000000-0000-4000-8000-000000000006");
  const badgeRequests = [];
  let badgeRequestFinished = false;
  page.on("request", request => { if (new URL(request.url()).pathname === "/api/portal/unread-count") badgeRequests.push(request); });
  page.on("requestfinished", request => { if (new URL(request.url()).pathname === "/api/portal/unread-count") badgeRequestFinished = true; });
  await page.goto(`${origin}/portal/payments`, { waitUntil: "domcontentloaded" });
  await page.getByRole("heading", { name: "Payments and receipts", exact: true }).waitFor();
  const firstBadgeRequest = await page.waitForRequest(request => new URL(request.url()).pathname === "/api/portal/unread-count");
  assert.ok(badgeRequests.includes(firstBadgeRequest), "the badge request should start from the mounted shell");
  assert.equal(badgeRequestFinished, false, "page content should be available before the deliberately delayed badge request finishes");
  await page.getByLabel("1 unread notifications", { exact: true }).waitFor();
  const nextBadgeRequest = page.waitForRequest(request => new URL(request.url()).pathname === "/api/portal/unread-count");
  await page.getByRole("navigation", { name: "Portal navigation" }).getByRole("link", { name: "Referrals", exact: true }).click();
  await page.getByRole("heading", { name: "Referrals", exact: true }).waitFor();
  await nextBadgeRequest;
  assert.equal(badgeRequests.length, 2, "the count refreshes after a Portal route change");
});

test("Portal sidebar prefetches on pointer intent instead of prefetching every route", async t => {
  const page=await authenticatedPage(t,"00000000-0000-4000-8000-000000000002"),prefetches=[];
  page.on("request",request=>{const url=new URL(request.url());if(url.pathname==="/portal/projects"&&request.headers().rsc==="1")prefetches.push(request);});
  await page.goto(`${origin}/portal/payments`);
  await page.getByRole("heading",{name:"Payments and receipts",exact:true}).waitFor();
  await page.waitForLoadState("networkidle");
  assert.equal(prefetches.length,0,"visible sidebar links should not prefetch before the user targets one");
  await page.getByRole("navigation",{name:"Portal navigation"}).getByRole("link",{name:"Projects",exact:true}).hover();
  await page.waitForRequest(request=>new URL(request.url()).pathname==="/portal/projects"&&request.headers().rsc==="1");
  assert.ok(prefetches.length > 0,"the targeted destination should prefetch on hover");
});

test("payment history stays invoice-authorized, paginated and exact without exposing provider metadata", async t => {
  const page = await authenticatedPage(t, "00000000-0000-4000-8000-000000000002");
  await page.goto(`${origin}/portal/payments`);
  await page.getByRole("region", { name: "Billing history by invoice" }).getByRole("heading", { name: "OFFLINE-INV-850", exact: true }).click();
  await page.getByRole("heading", { name: "Recorded payments", exact: true }).waitFor();
  await page.getByText("Recorded successful", { exact: true }).waitFor();
  assert.equal(await page.getByRole("heading", { name: "Payment confirmed", exact: true }).count(), 0);
  await page.goto(`${origin}/portal/payments/invoice/00000000-0000-4000-8000-000000000855`);
  assert.equal(await page.getByText(/9,007,199,254,740,993\.01/).count(), 2);
  await page.getByText("Voided", { exact: true }).waitFor();
  await page.goto(`${origin}/portal/payments?page=2`);
  await page.getByRole("heading", { name: "OFFLINE-INV-853", exact: true }).waitFor();
  await page.goto(`${origin}/portal/payments?page=3`);
  await page.getByRole("alert").filter({ hasText: "Payment history unavailable" }).waitFor();
  assert.equal(await page.getByText("No invoice history on this page", { exact: true }).count(), 0);
});

test("payment return checks validate ownership and invoice membership without treating a URL as provider confirmation", async t => {
  const page = await authenticatedPage(t, "00000000-0000-4000-8000-000000000002"), writes = [];
  page.on("request", request => { if (["POST","PUT","PATCH","DELETE"].includes(request.method())) writes.push(request.url()); });
  for (const [reference,status] of [["offline-ok",200],["offline-foreign",503],["offline-no-invoice",503],["offline-unmatched",503],["offline-denied",503],["offline-unknown",404]]) {
    const result = await page.request.get(`${origin}/api/client/payment-status?reference=${reference}`);
    assert.equal(result.status(), status);
    if (status === 200) { assert.match(result.headers()["cache-control"], /no-store/); assert.deepEqual(await result.json(), { status: "successful", invoiceId: "00000000-0000-4000-8000-000000000850" }); }
  }
  assert.equal((await page.request.get(`${origin}/api/client/payment-status?reference=a&reference=b`)).status(), 400);
  await page.goto(`${origin}/portal/payments?reference=offline-ok`);
  await page.getByRole("heading", { name: "Recorded successful", exact: true }).waitFor();
  assert.equal((await page.content()).includes("PAYMENT-METADATA-SECRET"), false);
  let checks = 0;
  await page.route("**/api/client/payment-status?reference=offline-unknown", route => { checks++; return route.fulfill({ status: checks === 1 ? 503 : 200, contentType: "application/json", body: JSON.stringify(checks === 1 ? { error: "Unavailable" } : { status: "successful", invoiceId: "00000000-0000-4000-8000-000000000850" }) }); });
  await page.goto(`${origin}/portal/payments?reference=offline-unknown`);
  await page.getByRole("heading", { name: "Payment status unavailable", exact: true }).waitFor();
  const returnStatus = page.getByRole("region", { name: "Payment return status" });
  assert.equal(await returnStatus.getByRole("link", { name: "Billing history", exact: true }).getAttribute("href"), "/portal/payments");
  assert.equal(await returnStatus.getByRole("link", { name: "Prepare a billing question", exact: true }).getAttribute("href"), "/portal/support/new");
  await page.getByRole("button", { name: "Check again", exact: true }).click();
  await page.getByRole("heading", { name: "Recorded successful", exact: true }).waitFor();
  assert.equal(await returnStatus.getByRole("link", { name: "Review payment and receipt records", exact: true }).getAttribute("href"), "/portal/payments/invoice/00000000-0000-4000-8000-000000000850");
  assert.equal(checks, 2); assert.deepEqual(writes, []);
});

test("referrals are account-owned and paginated without invented currency or referred-client access", async t => {
  const page = await authenticatedPage(t, "00000000-0000-4000-8000-000000000002");
  await page.goto(`${origin}/portal/referrals`);
  await page.getByRole("heading", { name: "Referral sharing is not active", exact: true }).waitFor();
  await page.getByRole("link", { name: "Prepare a referral question", exact: true }).click();
  await page.getByRole("heading", { name: "Prepare a support request", exact: true }).waitFor();
  assert.equal(await page.getByLabel("Subject", { exact: true }).inputValue(), "Referral program question");
  await page.goto(`${origin}/portal/referrals`);
  assert.equal(await page.getByRole("region", { name: "Your referral records" }).getByRole("link").count(), 25);
  await page.getByRole("navigation", { name: "Referral pages" }).getByRole("link", { name: "Next", exact: true }).click();
  await page.waitForURL(/page=2/);
  assert.equal(await page.getByRole("region", { name: "Your referral records" }).getByRole("link").count(), 3);
  await page.goto(`${origin}/portal/referrals/00000000-0000-4000-8000-000000002800`);
  await page.getByText("Payout recorded", { exact: true }).waitFor();
  const html = await page.content();
  for (const secret of ["9007199254740993.01", "REFERRAL-INTERNAL-SECRET", "FOREIGN-REFERRAL-SECRET"]) assert.equal(html.includes(secret), false);
  assert.equal(await page.locator('a[href="/portal/projects/00000000-0000-4000-8000-000000000965"]').count(), 0);
  await page.goto(`${origin}/portal/referrals/00000000-0000-4000-8000-000000002899`);
  await page.getByRole("alert").filter({ hasText: "Referral unavailable" }).waitFor();
  await page.goto(`${origin}/portal/referrals?page=3`);
  await page.getByRole("alert").filter({ hasText: "Referrals unavailable" }).waitFor();
});

test("Admin referral program terms stay local until business rules are approved", async t => {
  const page = await authenticatedPage(t), writes = [];
  page.on("request", request => { if (["POST", "PUT", "PATCH", "DELETE"].includes(request.method())) writes.push(request.url()); });
  await page.goto(`${origin}/admin/referrals/program`);
  await page.getByRole("heading", { name: "Referral program preparation", exact: true }).waitFor();
  await page.getByRole("heading", { name: "Program currently inactive", exact: true }).waitFor();
  const fields = page.locator("textarea");
  assert.equal(await fields.count(), 9);
  for (let index = 0; index < 8; index++) await fields.nth(index).fill(`Owner supplied draft decision ${index + 1}.`);
  await page.getByLabel("Proposed version", { exact: true }).fill("v1.0");
  await page.getByLabel("Approval route", { exact: true }).fill("Finance owner and independent super administrator approval.");
  await page.getByLabel("Proposed effective date", { exact: true }).fill("2026-08-01");
  await page.getByRole("button", { name: "Review program terms", exact: true }).click();
  await page.getByRole("status").filter({ hasText: "not been saved, approved, published or activated" }).waitFor();
  await page.getByText("Proposed version", { exact: true }).waitFor();
  await page.getByText("Approval route", { exact: true }).waitFor();
  await page.getByText("2026-08-01", { exact: true }).waitFor();
  await page.getByText(/preparer cannot approve their own terms/i).waitFor();
  const downloadPromise = page.waitForEvent("download");
  await page.getByRole("button", { name: "Download unapproved review copy", exact: true }).click();
  const download = await downloadPromise;
  assert.equal(download.suggestedFilename(), "meridian-referral-terms-v1.0.md");
  assert.equal(await page.getByRole("button", { name: "Save and activate unavailable", exact: true }).isDisabled(), true);
  assert.deepEqual(writes, []);
  const clientPage = await authenticatedPage(t, "00000000-0000-4000-8000-000000000002");
  await clientPage.goto(`${origin}/admin/referrals/program`);
  assert.equal(await clientPage.getByRole("heading", { name: "Program currently inactive", exact: true }).count(), 0);
});

test("Admin referral register enforces finance access, bounds rows and omits unverified payout amounts", async t => {
  const page = await authenticatedPage(t), writes = [];
  page.on("request", request => { if (["POST", "PUT", "PATCH", "DELETE"].includes(request.method())) writes.push(request.url()); });
  await page.goto(`${origin}/admin/referrals`);
  await page.getByRole("heading", { name: "Referral commissions", exact: true }).waitFor();
  await page.getByRole("heading", { name: "Referral rules are not verified", exact: true }).waitFor();
  assert.equal(await page.getByRole("region", { name: "Referral commission records" }).getByRole("article").count(), 25);
  await page.getByText(/referrer profile IDs are hidden until identity access is verified/).waitFor();
  assert.equal((await page.content()).includes("9007199254740993.01"), false);
  assert.equal((await page.content()).includes("00000000-0000-4000-8000-000000000002"), false);
  assert.equal((await page.content()).includes("00000000-0000-4000-8000-000000000965"), false);
  await page.getByRole("navigation", { name: "Referral commission pages" }).getByRole("link", { name: "Next", exact: true }).click();
  await page.waitForURL(/page=2/);
  assert.equal(await page.getByRole("region", { name: "Referral commission records" }).getByRole("article").count(), 4);
  await page.goto(`${origin}/admin/referrals?page=3`);
  await page.getByRole("alert").filter({ hasText: "this is not an empty register" }).waitFor();
  assert.deepEqual(writes, []);
  const clientPage = await authenticatedPage(t, "00000000-0000-4000-8000-000000000002");
  await clientPage.goto(`${origin}/admin/referrals`);
  assert.equal(await clientPage.getByRole("region", { name: "Referral commission records" }).count(), 0);
});

test("meeting details expose only scoped records, safe joins and approved client minutes while isolating minute failures", async t => {
  const page = await authenticatedPage(t, "00000000-0000-4000-8000-000000000002");
  await page.goto(`${origin}/portal/meetings`);
  assert.equal(await page.getByRole("region", { name: "Your meetings" }).getByRole("link").count(), 25);
  await page.getByRole("navigation", { name: "Meeting pages" }).getByRole("link", { name: "Next", exact: true }).click();
  await page.waitForURL(/page=2/);
  assert.equal(await page.getByRole("region", { name: "Your meetings" }).getByRole("link").count(), 3);
  await page.goto(`${origin}/portal/meetings/00000000-0000-4000-8000-000000002700`);
  await page.getByText("Confirmed", { exact: true }).waitFor();
  await page.getByText("Approved client summary", { exact: true }).waitFor();
  assert.equal(await page.getByRole("link", { name: "Join meeting", exact: true }).getAttribute("href"), "https://meet.example.invalid/client-review");
  for (const secret of ["MEETING-INTERNAL-SECRET","MEETING-ACTOR-SECRET","MINUTES-DISCUSSION-SECRET","MINUTES-ACTOR-SECRET","DRAFT-MINUTES-SECRET"]) assert.equal((await page.content()).includes(secret), false);
  await page.goto(`${origin}/portal/meetings/00000000-0000-4000-8000-000000002705`);
  assert.equal(await page.getByRole("link", { name: "Join meeting", exact: true }).count(), 0);
  for (const suffix of [2797,2796]) {
    await page.goto(`${origin}/portal/meetings/00000000-0000-4000-8000-${String(suffix).padStart(12,"0")}`);
    await page.getByRole("heading", { name: "Meeting details", exact: true }).waitFor();
    await page.getByRole("alert").filter({ hasText: "minutes could not be loaded" }).waitFor();
    assert.equal((await page.content()).includes("PRIVATE-MINUTES-SECRET"), false);
  }
  for (const suffix of [2799,2798]) {
    await page.goto(`${origin}/portal/meetings/00000000-0000-4000-8000-${String(suffix).padStart(12,"0")}`);
    await page.getByRole("alert").filter({ hasText: "Meeting unavailable" }).waitFor();
  }
  await page.goto(`${origin}/portal/meetings?page=3`);
  await page.getByRole("alert").filter({ hasText: "Meetings unavailable" }).waitFor();
});

test("Admin meeting scheduler prepares a local plan without creating or inviting anyone", async t => {
  const page = await authenticatedPage(t), writes = [];
  page.on("request", request => { if (["POST", "PUT", "PATCH", "DELETE"].includes(request.method())) writes.push(request.url()); });
  await page.goto(`${origin}/admin/meetings`);
  await page.getByRole("button", { name: "Prepare client meeting", exact: true }).click();
  await page.getByLabel("Meeting title", { exact: true }).fill("Delivery review call");
  await page.locator('select[name="project_id"]').selectOption("00000000-0000-4000-8000-000000000950");
  await page.locator('select[name="meeting_type"]').selectOption("review");
  await page.locator('select[name="provider"]').selectOption("zoom");
  await page.getByLabel("Proposed start · local time", { exact: true }).fill("2030-06-14T10:00");
  await page.getByLabel("Proposed end · local time", { exact: true }).fill("2030-06-14T11:00");
  await page.getByLabel("IANA time zone", { exact: true }).fill("Africa/Lagos");
  await page.getByLabel("Meeting link · optional", { exact: true }).fill("https://meet.example.invalid/delivery-review");
  await page.getByLabel("Proposed client agenda", { exact: true }).fill("Review the delivery checklist.");
  await page.getByRole("button", { name: "Review meeting preparation", exact: true }).click();
  await page.getByRole("status").filter({ hasText: "has not created a meeting, reserved availability" }).waitFor();
  await page.getByText("Delivery review call", { exact: true }).waitFor();
  await page.getByText("Review the delivery checklist.", { exact: true }).waitFor();
  assert.equal(await page.getByRole("button", { name: "Create meeting unavailable", exact: true }).isDisabled(), true);
  assert.deepEqual(writes, []);
});

test("Admin meeting register is paginated and distinguishes a failed read from an empty page", async t => {
  const page = await authenticatedPage(t);
  await page.goto(`${origin}/admin/meetings`);
  const register = page.getByRole("region", { name: "Meeting register" });
  await register.getByRole("link").first().waitFor();
  assert.equal(await register.getByRole("link").count(), 25);
  await page.getByRole("navigation", { name: "Admin meeting pages" }).getByRole("link", { name: "Next", exact: true }).click();
  await page.waitForURL(/page=2/);
  assert.equal(await register.getByRole("link").count(), 6);
  assert.equal(await page.getByRole("navigation", { name: "Admin meeting pages" }).getByRole("link", { name: "Next", exact: true }).count(), 0);
  await page.goto(`${origin}/admin/meetings?page=3`);
  await page.getByRole("alert").filter({ hasText: "This is not an empty register" }).waitFor();
  assert.equal(await page.getByText("No meetings were returned for this page.", { exact: true }).count(), 0);
});

test("Admin meeting minutes pass only the editor projection to the browser", async t => {
  const page = await authenticatedPage(t), writes = [];
  page.on("request", request => { if (["POST", "PUT", "PATCH", "DELETE"].includes(request.method())) writes.push(request.url()); });
  await page.goto(`${origin}/admin/meetings/00000000-0000-4000-8000-000000002700`);
  await page.getByText("Minutes workflow preparation", { exact: true }).waitFor();
  assert.equal(await page.getByPlaceholder("Summary").inputValue(), "Approved client summary");
  assert.equal((await page.content()).includes("MINUTES-ACTOR-SECRET"), false);
  assert.equal((await page.content()).includes("published_at"), false);
  await page.getByPlaceholder("Summary").fill("Prepared replacement summary");
  await page.getByRole("button", { name: "Review minutes preparation", exact: true }).click();
  await page.getByRole("status").filter({ hasText: "Nothing was saved, approved, published or shared" }).waitFor();
  await page.getByText("Prepared replacement summary", { exact: true }).waitFor();
  assert.equal(await page.getByRole("button", { name: "Save draft unavailable", exact: true }).isDisabled(), true);
  assert.equal(await page.getByRole("button", { name: "Archive unavailable", exact: true }).isDisabled(), true);
  assert.deepEqual(writes, []);
});

test("Admin meeting details do not expose an unsafe provider URL as a link", async t => {
  const page = await authenticatedPage(t);
  await page.goto(`${origin}/admin/meetings/00000000-0000-4000-8000-000000002795`);
  await page.getByRole("heading", { name: "Client delivery review", exact: true }).waitFor();
  await page.getByText("Meeting link is unavailable because its URL could not be verified as HTTPS.", { exact: true }).waitFor();
  assert.equal(await page.getByRole("link", { name: "Open meeting link", exact: true }).count(), 0);
  assert.equal((await page.content()).includes('href="javascript:alert(1)"'), false);
  await page.goto(`${origin}/admin/meetings/00000000-0000-4000-8000-000000002798`);
  await page.getByRole("heading", { name: "Client delivery review", exact: true }).waitFor();
  await page.getByText("Meeting time unavailable · Not/AZone", { exact: true }).waitFor();
});

test("Admin meeting detail separates failed reads from missing meeting or minutes records", async t => {
  const page = await authenticatedPage(t);
  await page.goto(`${origin}/admin/meetings/00000000-0000-4000-8000-000000002794`);
  await page.getByRole("heading", { name: "Meeting unavailable", exact: true }).waitFor();
  await page.getByRole("link", { name: "Back to meetings", exact: true }).waitFor();
  assert.equal(await page.getByText("Meeting not found", { exact: true }).count(), 0);
  await page.goto(`${origin}/admin/meetings/00000000-0000-4000-8000-000000002797`);
  await page.getByRole("heading", { name: "Client delivery review", exact: true }).waitFor();
  await page.getByRole("heading", { name: "Minutes unavailable", exact: true }).waitFor();
  assert.equal(await page.getByRole("button", { name: "Review minutes preparation", exact: true }).count(), 0);
});

test("dashboard previews and project pages stay bounded and show independent failures instead of false zero metrics", async t => {
  const page = await authenticatedPage(t, "00000000-0000-4000-8000-000000000002");
  const unreadCountRequests = [];
  page.on("request", request => {
    if (new URL(request.url()).pathname === "/api/portal/unread-count") unreadCountRequests.push(request.url());
  });
  await page.goto(`${origin}/portal`);
  await page.getByRole("heading", { name: "Recent projects", exact: true }).waitFor();
  await page.getByText(/^Unread notifications: (?:Unavailable|\d+)$/, { exact: true }).waitFor();
  assert.equal(unreadCountRequests.length, 1);
  assert.equal(await page.locator('a[href^="/portal/projects/"]').count(), 6);
  assert.equal(await page.locator('a[href^="/portal/notifications/"]').count(), 5);
  let html = await page.content();
  for (const secret of ["FOREIGN PROJECT", "Internal delivery planning notes", "Confirm the kickoff date", "0% average progress"]) assert.equal(html.includes(secret), false);
  await page.screenshot({ path: join(screenshotDirectory, "meridian-overview-offline-desktop.png") });
  await page.goto(`${origin}/portal/projects`);
  const projectRows=page.getByRole("region", { name: "Your projects" }).getByRole("link");
  await projectRows.first().waitFor();
  assert.equal(await projectRows.count(), 25);
  await page.getByRole("navigation", { name: "Project pages" }).getByRole("link", { name: "Next", exact: true }).click();
  await page.waitForURL(/page=2/);
  assert.equal(await page.getByRole("region", { name: "Your projects" }).getByRole("link").count(), 5);
  await page.goto(`${origin}/portal/projects?page=3`);
  await page.getByRole("alert").filter({ hasText: "Projects unavailable" }).waitFor();
  const other = await authenticatedPage(t, "00000000-0000-4000-8000-000000000004");
  await other.goto(`${origin}/portal`);
  await other.getByRole("alert").filter({ hasText: "Projects unavailable" }).waitFor();
  await other.getByText("Unread notifications: Unavailable", { exact: true }).waitFor();
  await other.getByRole("heading", { name: "Account updates", exact: true }).waitFor();
});

test("mobile meeting and billing workspaces remain connected without horizontal overflow", async t => {
  const page = await authenticatedPage(t, "00000000-0000-4000-8000-000000000002");
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto(`${origin}/portal/meetings/00000000-0000-4000-8000-000000002700`);
  await page.getByRole("heading", { name: "Client minutes", exact: true }).waitFor();
  assert.equal(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), true);
  await page.screenshot({ path: join(screenshotDirectory, "meridian-meeting-offline-mobile.png"), fullPage: true });
  await page.getByRole("button", { name: "Open navigation", exact: true }).click();
  await page.getByRole("navigation", { name: "Mobile portal navigation" }).getByRole("link", { name: "Payments", exact: true }).click();
  await page.getByRole("heading", { name: "Payments and receipts", exact: true }).waitFor();
  assert.equal(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), true);
});

test("people and HR records are paginated and preserve separate directory, relationship and HR permissions",async t=>{
  const page=await authenticatedPage(t);
  await page.goto(`${origin}/admin/people`);
  const peopleRows=page.getByRole("region",{name:"People records"}).getByRole("link");
  await peopleRows.first().waitFor();
  assert.equal(await peopleRows.count(),25);
  await page.getByRole("navigation",{name:"People pages"}).getByRole("link",{name:"Next",exact:true}).click();await page.waitForURL(/page=2/);
  assert.equal(await page.getByRole("region",{name:"People records"}).getByRole("link").count(),4);
  await page.goto(`${origin}/admin/people/00000000-0000-4000-8000-000000000005`);
  await page.getByRole("heading",{name:"Identity and working context",exact:true}).waitFor();
  await page.getByText("contractor",{exact:true}).waitFor();
  await page.screenshot({ path: join(screenshotDirectory, "meridian-people-offline-desktop.png"), fullPage: true });
  await page.goto(`${origin}/admin/hr`);
  const employeeRows=page.getByRole("region",{name:"Employee records records"}).getByRole("link");
  await employeeRows.first().waitFor();
  assert.equal(await employeeRows.count(),25);
  await page.goto(`${origin}/admin/hr/employees/00000000-0000-4000-8000-000000003300`);
  await page.getByRole("heading",{name:"Lifecycle record",exact:true}).waitFor();
  assert.equal(await page.getByRole("link",{name:"Open training resources",exact:true}).getAttribute("href"),"/admin/training");
  assert.equal((await page.content()).includes("HR-PAYROLL-SECRET"),false);
  await page.goto(`${origin}/admin/hr/contractors/00000000-0000-4000-8000-000000003400`);
  await page.getByText("Project delivery engagement",{exact:true}).waitFor();
  assert.equal((await page.content()).includes("CONTRACTOR-FINANCE-SECRET"),false);
  const reader=await authenticatedPage(t,"00000000-0000-4000-8000-000000000003");
  await reader.goto(`${origin}/admin/people/00000000-0000-4000-8000-000000000005`);
  await reader.getByText("HR records require separate authorization.",{exact:true}).waitFor();
  await reader.goto(`${origin}/admin/hr`);await reader.getByRole("heading",{name:"Permission required",exact:true}).waitFor();
});

test("leave register shows bounded dates without HR reasons or approval controls",async t=>{
  const page=await authenticatedPage(t),writes=[];page.on("request",request=>{if(["POST","PUT","PATCH","DELETE"].includes(request.method()))writes.push(request.url());});
  await page.goto(`${origin}/admin/hr/leave`);
  await page.getByRole("heading",{name:"Leave records",exact:true}).waitFor();
  const rows=page.getByRole("region",{name:"Leave records records"});
  assert.equal(await rows.getByRole("link").count(),3);
  await page.getByRole("link",{name:/annual.*Operations Reader/}).click();
  await page.waitForURL(/\/admin\/hr\/leave\/[0-9a-f-]+$/i);
  await page.getByRole("heading",{name:"annual",exact:true}).waitFor();
  assert.ok(await page.getByText("Operations Reader",{exact:true}).count()>=1);
  await page.getByText("2026-06-10",{exact:true}).waitFor();
  await page.getByText("2026-06-12",{exact:true}).waitFor();
  assert.equal((await page.content()).includes("LEAVE-PRIVATE-REASON-SECRET"),false);
  assert.equal((await page.content()).includes("MEDICAL-PRIVATE-REASON-SECRET"),false);
  assert.equal(await page.getByRole("button").count(),0);
  const client=await authenticatedPage(t,"00000000-0000-4000-8000-000000000002");
  await client.goto(`${origin}/admin/hr/leave`);
  await client.getByRole("heading",{name:"Permission required",exact:true}).waitFor();
  assert.deepEqual(writes,[]);
});

test("recruitment details separate opening access from applicant contact data and decisions",async t=>{
  const admin=await authenticatedPage(t),writes=[];admin.on("request",request=>{if(["POST","PUT","PATCH","DELETE"].includes(request.method()))writes.push(request.url());});
  await admin.goto(`${origin}/admin/hr/recruitment`);
  await admin.getByRole("heading",{name:"Recruitment openings",exact:true}).waitFor();
  await admin.getByRole("link",{name:/Delivery coordinator/}).click();
  await admin.getByRole("heading",{name:"Delivery coordinator",exact:true}).waitFor();
  await admin.getByText("Ruth Candidate",{exact:true}).waitFor();
  await admin.getByText("ruth@example.invalid",{exact:true}).waitFor();
  assert.equal((await admin.content()).includes("APPLICANT-PHONE-SECRET"),false);
  assert.equal((await admin.content()).includes("APPLICANT-NOTES-SECRET"),false);
  assert.equal(await admin.getByRole("button").count(),0);
  const client=await authenticatedPage(t,"00000000-0000-4000-8000-000000000002");
  await client.goto(`${origin}/admin/hr/recruitment`);
  await client.getByRole("heading",{name:"Permission required",exact:true}).waitFor();
  assert.deepEqual(writes,[]);
});

test("resource preparation and version acknowledgement review make no writes or fake publication claims",async t=>{
  const page=await authenticatedPage(t),writes=[];page.on("request",request=>{if(["POST","PATCH","PUT","DELETE"].includes(request.method()))writes.push(request.url());});
  await page.goto(`${origin}/admin/resources/new`);
  await page.getByLabel("Title",{exact:true}).fill("Delivery operating guide");
  await page.getByLabel("Resource content",{exact:true}).fill("short");
  await page.getByLabel("Version note",{exact:true}).fill("Initial release");
  await page.getByRole("button",{name:"Review resource",exact:true}).click();
  await page.getByRole("alert").filter({hasText:"20–20,000"}).waitFor();
  await page.getByLabel("Resource content",{exact:true}).fill("Review the delivery checklist before each handover.");
  await page.getByRole("button",{name:"Review resource",exact:true}).click();
  await page.getByRole("status").filter({hasText:"has not been saved, published"}).waitFor();
  assert.equal(await page.getByRole("button",{name:"Save draft",exact:true}).isDisabled(),true);
  assert.equal(await page.getByRole("button",{name:"Publish resource",exact:true}).isDisabled(),true);
  await page.getByRole("button",{name:"Edit preparation",exact:true}).click();
  assert.equal(await page.getByLabel("Title",{exact:true}).inputValue(),"Delivery operating guide");
  const reader=await authenticatedPage(t,"00000000-0000-4000-8000-000000000003");reader.on("request",request=>{if(["POST","PATCH","PUT","DELETE"].includes(request.method()))writes.push(request.url());});
  await reader.goto(`${origin}/admin/resources/00000000-0000-4000-8000-000000003500`);
  await reader.getByText("No acknowledgement was returned for your account and this exact version.",{exact:true}).waitFor();
  assert.equal(await reader.getByRole("button",{name:"Review acknowledgement",exact:true}).isDisabled(),true);
  await reader.getByLabel(/I have reviewed the current published resource, version 2/).check();
  await reader.getByRole("button",{name:"Review acknowledgement",exact:true}).click();
  await reader.getByRole("status").filter({hasText:"No acknowledgement has been recorded"}).waitFor();
  assert.equal(await reader.getByRole("button",{name:"Record acknowledgement",exact:true}).isDisabled(),true);
  await reader.goto(`${origin}/admin/resources/00000000-0000-4000-8000-000000003501`);
  await reader.getByText("Your acknowledgement of version 1 was recorded",{exact:false}).waitFor();
  assert.equal(await reader.getByRole("button",{name:"Review acknowledgement",exact:true}).count(),0);
  assert.deepEqual(writes,[]);
});

test("resource audience and department checks distinguish contractors from staff despite the same canonical role",async t=>{
  const page=await authenticatedPage(t,"00000000-0000-4000-8000-000000000003");
  await page.goto(`${origin}/admin/resources`);
  assert.equal(await page.getByRole("region",{name:"Resource Center records"}).getByRole("link").count(),25);
  const html=await page.content();for(const secret of ["FOUNDER-RESOURCE-SECRET","DRAFT-RESOURCE-SECRET","OTHER-DEPARTMENT-RESOURCE-SECRET","UNMAPPED-AUDIENCE-RESOURCE-SECRET"])assert.equal(html.includes(secret),false);
  await page.getByRole("navigation",{name:"Resource Center pages"}).getByRole("link",{name:"Next",exact:true}).click();await page.waitForURL(/page=2/);
  assert.equal(await page.getByRole("region",{name:"Resource Center records"}).getByRole("link").count(),4);
  await page.goto(`${origin}/admin/resources/new`);await page.getByRole("heading",{name:"Permission required",exact:true}).waitFor();
  const contractor=await authenticatedPage(t,"00000000-0000-4000-8000-000000000005");
  await contractor.goto(`${origin}/admin/resources`);
  assert.equal(await contractor.getByRole("region",{name:"Resource Center records"}).getByRole("link").count(),1);
  await contractor.getByRole("heading",{name:"Shared contractor playbook",exact:true}).click();
  await contractor.getByText("Shared staff and contractor guidance.",{exact:true}).waitFor();
  await contractor.goto(`${origin}/admin/resources/00000000-0000-4000-8000-000000003500`);
  assert.equal((await contractor.content()).includes("Staff-only operating instructions."),false);
  await contractor.goto(`${origin}/admin/communications/00000000-0000-4000-8000-000000003600`);
  await contractor.getByRole("alert").filter({hasText:"Conversation unavailable"}).waitFor();
  assert.equal((await contractor.content()).includes("Delivery team latest note"),false);
  const expired=await authenticatedPage(t,"00000000-0000-4000-8000-000000000007");
  await expired.goto(`${origin}/admin/resources/00000000-0000-4000-8000-000000003501`);
  await expired.getByRole("alert").filter({hasText:"Resource unavailable"}).waitFor();
  assert.equal((await expired.content()).includes("Shared staff and contractor guidance."),false);
});

test("training register filters to visible training resources and does not claim completion",async t=>{
  const admin=await authenticatedPage(t);
  await admin.goto(`${origin}/admin/training`);
  await admin.getByRole("heading",{name:"Training and acknowledgements",exact:true}).waitFor();
  const rows=admin.getByRole("region",{name:"Training and acknowledgements records"});
  assert.equal(await rows.getByRole("link").count(),1);
  await admin.getByText("Secure project handover training",{exact:true}).waitFor();
  await admin.getByText(/Acknowledgement required/).waitFor();
  assert.equal((await admin.content()).includes("Training complete"),false);
  const reader=await authenticatedPage(t,"00000000-0000-4000-8000-000000000003");
  await reader.goto(`${origin}/admin/training`);
  assert.equal(await reader.getByRole("region",{name:"Training and acknowledgements records"}).getByRole("link").count(),1);
  await reader.getByRole("link",{name:/Secure project handover training/}).click();
  await reader.getByText("No acknowledgement was returned for your account and this exact version.",{exact:true}).waitFor();
  assert.equal(await reader.getByRole("button",{name:"Record acknowledgement",exact:true}).count(),0);
  const client=await authenticatedPage(t,"00000000-0000-4000-8000-000000000002");
  await client.goto(`${origin}/admin/training`);
  await client.getByRole("heading",{name:"Permission required",exact:true}).waitFor();
});

test("internal conversation and channel views require current participation and keep their identities separate",async t=>{
  const page=await authenticatedPage(t,"00000000-0000-4000-8000-000000000003");
  await page.goto(`${origin}/admin/communications`);
  const conversationRows=page.getByRole("region",{name:"Your conversations records"}).getByRole("link");
  await conversationRows.first().waitFor();
  assert.equal(await conversationRows.count(),25);
  await page.goto(`${origin}/admin/communications/00000000-0000-4000-8000-000000003600`);
  const messageRows=page.getByRole("region",{name:"Internal message history"}).getByRole("article");
  await messageRows.first().waitFor();
  assert.equal(await messageRows.count(),50);
  await page.getByText("Delivery team latest note",{exact:true}).waitFor();
  assert.equal((await page.content()).includes("INTERNAL-DELETED-SECRET"),false);
  assert.equal(await page.getByRole("button",{name:"Send message",exact:true}).isDisabled(),true);
  await page.getByRole("navigation",{name:"Internal history pages"}).getByRole("link",{name:"Older messages",exact:true}).click();
  await page.getByText("Internal earliest note",{exact:true}).waitFor();
  assert.equal(await page.getByRole("region",{name:"Internal message history"}).getByRole("article").count(),2);
  for(const suffix of [3601,3602]){await page.goto(`${origin}/admin/communications/00000000-0000-4000-8000-${String(suffix).padStart(12,"0")}`);for(const secret of ["PRIVATE-DM-SECRET","LEFT-OPERATIONS-THREAD-SECRET"])assert.equal((await page.content()).includes(secret),false);}
  await page.goto(`${origin}/admin/communications/channels`);
  const channelRows=page.getByRole("region",{name:"Your channels records"}).getByRole("link");
  await channelRows.first().waitFor();
  assert.equal(await channelRows.count(),25);
  await page.goto(`${origin}/admin/communications/channels/00000000-0000-4000-8000-000000003800`);
  await page.getByText("Channel identity is separate from conversation identity.",{exact:false}).waitFor();
  assert.equal(await page.getByRole("region",{name:"Internal message history"}).count(),0);
  await page.goto(`${origin}/admin/communications/channels/00000000-0000-4000-8000-000000003801`);
  assert.equal((await page.content()).includes("PRIVATE-CHANNEL-SECRET"),false);
  await page.goto(`${origin}/admin/communications/channels/00000000-0000-4000-8000-000000003897`);
  await page.getByRole("heading",{name:"Delivery channel",exact:true}).waitFor();
  await page.goto(`${origin}/admin/communications/00000000-0000-4000-8000-000000003695`);
  await page.getByRole("heading",{name:"Delivery team conversation",exact:true}).waitFor();
});

test("internal failures stay explicit and unexpected private resource/channel/message rows are never rendered",async t=>{
  const admin=await authenticatedPage(t);await admin.goto(`${origin}/admin/people?page=3`);await admin.getByRole("alert").filter({hasText:"People unavailable"}).waitFor();
  await admin.goto(`${origin}/admin/hr?page=3`);await admin.getByRole("alert").filter({hasText:"Employee records unavailable"}).waitFor();
  const reader=await authenticatedPage(t,"00000000-0000-4000-8000-000000000003");
  for(const suffix of [3598,3599]){await reader.goto(`${origin}/admin/resources/00000000-0000-4000-8000-${String(suffix).padStart(12,"0")}`);await reader.getByRole("alert").filter({hasText:"Resource unavailable"}).waitFor();assert.equal((await reader.content()).includes("FOUNDER-RESOURCE-SECRET"),false);}
  await reader.goto(`${origin}/admin/resources/00000000-0000-4000-8000-000000003502`);await reader.getByRole("alert").filter({hasText:"Acknowledgement status unavailable"}).waitFor();
  assert.equal(await reader.getByRole("button",{name:"Review acknowledgement",exact:true}).count(),0);
  await reader.goto(`${origin}/admin/communications/00000000-0000-4000-8000-000000003699`);await reader.getByRole("alert").filter({hasText:"Conversation unavailable"}).waitFor();
  for(const suffix of [3698,3697]){await reader.goto(`${origin}/admin/communications/00000000-0000-4000-8000-${String(suffix).padStart(12,"0")}`);await reader.getByRole("alert").filter({hasText:"Messages unavailable"}).waitFor();assert.equal((await reader.content()).includes("FOREIGN-INTERNAL-MESSAGE-SECRET"),false);}
  await reader.goto(`${origin}/admin/communications/channels/00000000-0000-4000-8000-000000003899`);await reader.getByRole("alert").filter({hasText:"Channel unavailable"}).waitFor();assert.equal((await reader.content()).includes("PRIVATE-CHANNEL-SECRET"),false);
  await reader.goto(`${origin}/admin/communications/channels/00000000-0000-4000-8000-000000003898`);await reader.getByRole("alert").filter({hasText:"Channel unavailable"}).waitFor();
  await reader.goto(`${origin}/admin/communications/00000000-0000-4000-8000-000000003696`);await reader.getByRole("alert").filter({hasText:"Conversation unavailable"}).waitFor();
});

test("a client cannot enter internal people, HR, resource or communication workspaces",async t=>{
  const page=await authenticatedPage(t,"00000000-0000-4000-8000-000000000002");
  for(const path of ["/admin/people","/admin/people/00000000-0000-4000-8000-000000000003","/admin/hr","/admin/hr/contractors","/admin/resources","/admin/resources/new","/admin/resources/00000000-0000-4000-8000-000000003500","/admin/communications","/admin/communications/channels"]){await page.goto(`${origin}${path}`);await page.getByRole("heading",{name:"Permission required",exact:true}).waitFor();assert.equal((await page.content()).includes("Staff-only operating instructions."),false);}
});

test("mobile internal navigation and current resource review remain usable without horizontal overflow",async t=>{
  const page=await authenticatedPage(t,"00000000-0000-4000-8000-000000000003");await page.setViewportSize({width:390,height:844});
  await page.goto(`${origin}/admin/people`);await page.getByRole("heading",{name:"People",exact:true}).waitFor();
  const mobileNavigation = page.getByText("Admin navigation",{exact:true});assert.equal(await mobileNavigation.count(),1);await mobileNavigation.click();
  await page.getByRole("navigation",{name:"Knowledge",exact:true}).getByRole("link",{name:"Resource Center",exact:true}).click();
  await page.getByRole("heading",{name:"Resource Center",exact:true}).waitFor();
  await page.goto(`${origin}/admin/resources/00000000-0000-4000-8000-000000003500`);
  await page.getByRole("heading",{name:"Current resource version",exact:true}).waitFor();assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),true);
  await page.screenshot({ path: join(screenshotDirectory, "meridian-resource-offline-mobile.png"), fullPage: true });
  await page.getByRole("navigation",{name:"Internal workspaces",exact:true}).getByRole("link",{name:"Communication",exact:true}).click();
  await page.getByRole("heading",{name:"Your conversations",exact:true}).waitFor();assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),true);
});
