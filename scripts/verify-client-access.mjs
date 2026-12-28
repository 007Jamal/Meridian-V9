import { spawnSync } from "node:child_process";
import { randomBytes, randomUUID } from "node:crypto";
import { mkdirSync, writeFileSync, unlinkSync } from "node:fs";
import { assessClientAccess } from "./client-access-result.mjs";
import { classifyDatabaseError } from "./database-error-diagnostic.mjs";

// Explicitly opt in: creates two disposable Auth accounts, changes only their
// names/usernames and attempts a rejected self-deactivation, then deletes those same
// accounts. No email sends, role promotions or existing-customer writes.
if (!process.argv.includes("--live-fixtures")) {
  console.error("Use --live-fixtures to authorize disposable live account checks.");
  process.exit(1);
}
const base = new URL(process.env.NEXT_PUBLIC_SUPABASE_URL ?? "");
if (base.protocol !== "https:" || base.username || base.password) throw new Error("A clean HTTPS project URL is required");
const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
const publicKey = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
if (!serviceKey || !publicKey) throw new Error("Supabase bindings are required");
const run = randomUUID();
const journal = `/workspace/scratch/meridian-client-check-${run}.json`;
const fixtures = [];
const report = { checked_at: new Date().toISOString(), anonymous: [], fixtures: [], writes: [], cross_client: [], business_access: [], cleanup: [], limitations: [] };
const privateTables = ["profiles", "projects", "proposals", "agreements", "invoices", "permission_grants", "client_organizations"];

function request(path, { method = "GET", admin = false, token, body } = {}) {
  const key = admin ? serviceKey : publicKey;
  const config = [
    `url = ${JSON.stringify(new URL(path, base).href)}`,
    `request = ${JSON.stringify(method)}`,
    `header = ${JSON.stringify(`apikey: ${key}`)}`,
    ...(admin || token ? [`header = ${JSON.stringify(`Authorization: Bearer ${admin ? serviceKey : token}`)}`] : []),
    ...(body ? ['header = "Content-Type: application/json"', `data = ${JSON.stringify(JSON.stringify(body))}`] : []),
  ].join("\n");
  const result = spawnSync("curl", ["--silent", "--show-error", "--max-time", "25", "--config", "-", "--write-out", "\n%{http_code}"], { input: config, encoding: "utf8", maxBuffer: 2 * 1024 * 1024 });
  if (result.status !== 0) throw new Error("transport_failure");
  const separator = result.stdout.lastIndexOf("\n");
  const status = Number(result.stdout.slice(separator + 1));
  let data;
  try { data = JSON.parse(result.stdout.slice(0, separator)); } catch { data = null; }
  const rawCode = data?.error_code ?? data?.code;
  const code = typeof rawCode === "string" && /^[A-Za-z0-9_]{1,40}$/.test(rawCode) ? rawCode : null;
  return { status, code, data, diagnostic: classifyDatabaseError(data?.message), failure_kind: typeof data?.message === "string" && data.message.startsWith("infinite recursion detected in policy") ? "recursive_rls_policy" : null };
}
const summary = result => ({ http: result.status, code: result.code, ...(result.diagnostic ? { diagnostic: result.diagnostic } : {}), ...(result.failure_kind ? { failure_kind: result.failure_kind } : {}) });
const denied = result => [401, 403].includes(result.status) || (result.status === 200 && Array.isArray(result.data) && result.data.length === 0);
function remember() {
  mkdirSync("/workspace/scratch", { recursive: true });
  writeFileSync(journal, JSON.stringify({ run, accounts: fixtures.map(({ id }) => id) }), { mode: 0o600 });
}

try {
  for (const table of privateTables) {
    const result = request(`/rest/v1/${table}?select=id&limit=0`);
    report.anonymous.push({ table, ...summary(result), table_grant_denied: result.code === "42501" });
  }
  for (let index = 0; index < 2; index++) {
    const email = `meridian-check-${run}-${index}@example.invalid`;
    const password = randomBytes(32).toString("base64url");
    const created = request("/auth/v1/admin/users", { admin: true, method: "POST", body: {
      email, password, email_confirm: true,
      user_metadata: { full_name: "Meridian access verification", username: `check_${run.replaceAll("-", "")}_${index}` },
      app_metadata: { meridian_verification_run: run },
    } });
    if (created.status !== 200 || typeof created.data?.id !== "string") {
      report.fixtures.push({ account: index + 1, created: false, ...summary(created) });
      throw new Error("auth_fixture_creation_failed");
    }
    const fixture = { id: created.data.id, token: null, index };
    fixtures.push(fixture);
    remember();
    const login = request("/auth/v1/token?grant_type=password", { method: "POST", body: { email, password } });
    if (login.status !== 200 || typeof login.data?.access_token !== "string") throw new Error("fixture_login_failed");
    fixture.token = login.data.access_token;
    const profile = request(`/rest/v1/profiles?select=id,role,employment_status,suspended_at&id=eq.${fixture.id}`, { admin: true });
    const own = request(`/rest/v1/profiles?select=id&id=eq.${fixture.id}`, { token: fixture.token });
    fixture.profile = profile.data?.[0];
    report.fixtures.push({ account: index + 1, created: true, authenticated: true,
      profile_created: Boolean(fixture.profile),
      active_client_profile: fixture.profile?.role === "client" && fixture.profile?.employment_status === "active" && !fixture.profile?.suspended_at,
      self_profile: { ...summary(own), visible: own.data?.[0]?.id === fixture.id },
    });
  }
  if (!fixtures.every(f => f.profile && report.fixtures[f.index]?.active_client_profile)) {
    report.limitations.push("Disposable Auth accounts did not receive active Client profiles; full client isolation cannot be established with these fixtures.");
  } else {
    const [a, b] = fixtures;
    const cross = request(`/rest/v1/profiles?select=id&id=eq.${b.id}`, { token: a.token });
    report.cross_client.push({ table: "profiles", positive_control: true, ...summary(cross), denied: denied(cross) });
    for (const [actor, target, name, label] of [[a, a, "Meridian verification updated", "client_own_profile"], [a, b, "Cross-account update must be denied", "client_other_profile"], [null, a, "Service verification updated", "service_profile"]]) {
      const username = label === "client_own_profile" ? `check_updated_${run.replaceAll("-", "")}` : null;
      const result = request(`/rest/v1/profiles?id=eq.${target.id}`, { method: "PATCH", admin: !actor, token: actor?.token, body: { full_name: name, ...(username ? { username } : {}) } });
      const after = request(`/rest/v1/profiles?select=full_name,username&id=eq.${target.id}`, { admin: true });
      const nameChanged = after.data?.[0]?.full_name === name;
      const usernameChanged = Boolean(username && after.data?.[0]?.username === username);
      report.writes.push({ operation: label, ...summary(result), changed: nameChanged && (!username || usernameChanged), ...(username ? { name_changed: nameChanged, username_changed: usernameChanged } : {}) });
    }
    for (const table of privateTables.filter(t => t !== "profiles")) {
      const control = request(`/rest/v1/${table}?select=id&limit=1`, { admin: true });
      const record = control.data?.[0]?.id;
      if (["projects", "invoices"].includes(table)) {
        const read = request(`/rest/v1/${table}?select=id&limit=1`, { token: a.token });
        // A primary key cannot be NULL. These probes test privileges without
        // changing customer data, regardless of the deployed ownership policy.
        const body = table === "projects" ? { title: "Access verification only" } : { description: "Access verification only" };
        const clientUpdate = request(`/rest/v1/${table}?id=is.null`, { method: "PATCH", token: a.token, body });
        const serviceUpdate = request(`/rest/v1/${table}?id=is.null`, { method: "PATCH", admin: true, body });
        report.business_access.push({ table, positive_control_available: Boolean(record), client_read: { ...summary(read), returned_any_id: Array.isArray(read.data) && read.data.length > 0 }, client_zero_row_update: summary(clientUpdate), service_zero_row_update: summary(serviceUpdate) });
      }
      if (!record) { report.cross_client.push({ table, verified: false, reason: control.status === 200 ? "no_foreign_record_available" : "positive_control_unavailable", ...summary(control) }); continue; }
      const result = request(`/rest/v1/${table}?select=id&id=eq.${record}`, { token: a.token });
      report.cross_client.push({ table, positive_control: true, ...summary(result), denied: denied(result) });
    }
    const invoiceList = request("/rest/v1/rpc/meridian_client_invoices", { method: "POST", token: a.token, body: { p_id: null, p_page: 1 } });
    const missingInvoice = request("/rest/v1/rpc/meridian_client_invoices", { method: "POST", token: a.token, body: { p_id: randomUUID(), p_page: 1 } });
    const validList = invoiceList.status === 200 && Array.isArray(invoiceList.data?.invoices)
      && invoiceList.data.invoices.length === 0 && invoiceList.data.page === 1 && invoiceList.data.has_more === false;
    const validMissing = missingInvoice.status === 200 && missingInvoice.data?.invoice === null;
    report.invoice_gateway = { available: !["PGRST202", "PGRST203"].includes(invoiceList.code) && invoiceList.status !== 404,
      list: summary(invoiceList), empty_for_new_client: validList, missing_record: summary(missingInvoice),
      missing_record_hidden: validMissing, smoke_verified: validList && validMissing,
      note: "Empty-account and nonexistent-ID smoke checks do not establish actual invoice ownership, organization revocation, provider payments or legacy direct-table rules." };
    // Attempt only a reduction of this disposable account's own access. This
    // must be rejected; never attempt a live role promotion for verification.
    const protectedFields = request(`/rest/v1/profiles?id=eq.${a.id}`, { method: "PATCH", token: a.token, body: { employment_status: "inactive" } });
    const afterProtected = request(`/rest/v1/profiles?select=employment_status&id=eq.${a.id}`, { admin: true });
    report.writes.push({ operation: "client_protected_fields", ...summary(protectedFields), changed: afterProtected.data?.[0]?.employment_status !== "active" });
  }
} catch (error) {
  report.failure = ["transport_failure", "auth_fixture_creation_failed", "fixture_login_failed"].includes(error.message) ? error.message : "verification_failed";
} finally {
  for (const fixture of fixtures) {
    try {
      const owner = request(`/auth/v1/admin/users/${fixture.id}`, { admin: true });
      if (owner.data?.app_metadata?.meridian_verification_run !== run) { report.cleanup.push({ account: fixture.index + 1, removed: false, reason: "fixture_ownership_not_confirmed" }); continue; }
      const removed = request(`/auth/v1/admin/users/${fixture.id}`, { admin: true, method: "DELETE" });
      const profile = request(`/rest/v1/profiles?select=id&id=eq.${fixture.id}`, { admin: true });
      report.cleanup.push({ account: fixture.index + 1, removed: removed.status === 200, profile_removed: profile.status === 200 && Array.isArray(profile.data) && profile.data.length === 0 });
    } catch { report.cleanup.push({ account: fixture.index + 1, removed: false, reason: "cleanup_request_failed" }); }
  }
  if (fixtures.length && report.cleanup.length === fixtures.length && report.cleanup.every(result => result.removed && result.profile_removed)) unlinkSync(journal);
}
report.limitations.push("Cloud SQL/TCP access is unavailable. INSERT/DELETE grants, other RLS policy definitions, organization membership/revocation and client-owned commercial actions are not established by these checks.");
report.limitations.push("Project/invoice UPDATE probes use id IS NULL and establish only privilege/error behavior, not row-level ownership or successful business writes. No project or invoice fixture is created.");
Object.assign(report, assessClientAccess(report));
writeFileSync("supabase/baseline/client-access-verification.json", JSON.stringify(report, null, 2) + "\n", { mode: 0o600 });
console.log(JSON.stringify(report, null, 2));
if (report.verification_status === "failed") process.exitCode = 1;
