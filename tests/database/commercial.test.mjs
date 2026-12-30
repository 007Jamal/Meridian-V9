import { before, beforeEach, after, test } from "node:test";
import assert from "node:assert/strict";
import { spawn, spawnSync } from "node:child_process";
import { readFileSync } from "node:fs";

const image = "postgres:17-alpine@sha256:84962f84a57fd2e6333de040999ad81cb6497e10bbf428579955fec06c5db325";
const dockerEnv = { ...process.env };
for (const name of ["DOCKER_HOST", "DOCKER_CONTEXT", "DOCKER_TLS", "DOCKER_TLS_VERIFY", "DOCKER_CERT_PATH"]) delete dockerEnv[name];
const dockerArgs = ["--host=unix:///var/run/docker.sock"];
const id = number => `00000000-0000-4000-8000-${String(number).padStart(12, "0")}`;
const literal = value => value === null || value === undefined ? "null" : `'${String(value).replaceAll("'", "''")}'`;
let container;

function docker(args, input) {
  return spawnSync("docker", [...dockerArgs, ...args], { env: dockerEnv, input, encoding: "utf8", maxBuffer: 4 * 1024 * 1024 });
}
function psqlArgs() {
  assert.match(container, /^[a-f0-9]{64}$/);
  return ["exec", "-i", container, "psql", "--username=postgres", "--dbname=meridian_test", "--no-psqlrc", "--quiet", "--tuples-only", "--no-align", "--set=ON_ERROR_STOP=1", "--set=VERBOSITY=verbose"];
}
function rawSql(statement, actor, role = "authenticated") {
  const context = actor ? `set role ${role}; set request.jwt.claim.sub = ${literal(actor)};` : "";
  return docker(psqlArgs(), `set client_min_messages = warning; ${context}\n${statement}`);
}
function sql(statement, actor) {
  const result = rawSql(statement, actor);
  assert.equal(result.status, 0, result.stderr);
  return result.stdout.trim();
}
function json(statement, actor) { return JSON.parse(sql(statement, actor)); }
function call(kind, record, action = null, version = null, note = null, accept = false) {
  return `select public.meridian_client_commercial(${literal(kind)}, ${literal(id(record))}::uuid, ${literal(action)}, ${literal(version)}, ${literal(note)}, ${accept ? "true" : "false"});`;
}
function review(record = 200, actor = 1, kind = "proposal") { return json(call(kind, record), id(actor)); }
function reject(statement, actor, code) {
  const result = rawSql(statement, id(actor));
  assert.notEqual(result.status, 0);
  assert.match(result.stderr, new RegExp(code));
}
function counts() {
  return json("select jsonb_build_object('responses', (select count(*) from public.client_commercial_responses), 'consents', (select count(*) from public.consent_records), 'audit', (select count(*) from public.audit_log));");
}

before(async () => {
  const result = docker(["run", "--detach", "--rm", "--network=none", "--env=POSTGRES_DB=meridian_test", "--env=POSTGRES_PASSWORD=local-fixture-only", "--label=meridian.test=commercial", image]);
  assert.equal(result.status, 0, result.stderr);
  container = result.stdout.trim();
  assert.match(container, /^[a-f0-9]{64}$/);
  let ready = false;
  for (let attempt = 0; attempt < 60; attempt++) {
    // The image starts an initialization-only Unix-socket server first. TCP is
    // available only after initialization and its shutdown have completed.
    if (docker(["exec", container, "pg_isready", "--host=127.0.0.1", "--username=postgres", "--dbname=meridian_test"]).status === 0) { ready = true; break; }
    await new Promise(resolve => setTimeout(resolve, 500));
  }
  assert.equal(ready, true, "Isolated PostgreSQL did not become ready");
  sql(readFileSync(new URL("./commercial-schema.sql", import.meta.url), "utf8"));
  sql(readFileSync(new URL("../../supabase/candidates/001_client_commercial_review.sql", import.meta.url), "utf8"));
});
beforeEach(() => sql(readFileSync(new URL("./commercial-seed.sql", import.meta.url), "utf8")));
after(() => {
  if (container && /^[a-f0-9]{64}$/.test(container)) {
    const result = docker(["rm", "--force", "--volumes", container]);
    assert.equal(result.status, 0, "Could not remove the test-owned PostgreSQL container");
  }
});

test("client review returns exact decimal terms and excludes internal approvals", () => {
  const result = review();
  assert.equal(result.document.amount, "1000.00");
  assert.equal(result.document.scope, "Reviewed scope");
  assert.equal(Object.hasOwn(result.document, "approved_by"), false);
  assert.match(result.version, /^[a-f0-9]{64}$/);
  assert.ok(result.actions.includes("accept_proposal"));
  assert.deepEqual(counts(), { responses: 0, consents: 0, audit: 0 });
});

test("another client, an unrelated staff member and an unknown record disclose nothing", () => {
  reject(call("proposal", 200), 2, "42501");
  reject(call("proposal", 200), 5, "42501");
  reject(call("proposal", 999), 1, "42501");
});

test("organization members can review while a billing contact without membership cannot", () => {
  assert.equal(review(201, 3).document.title, "Organization proposal");
  assert.equal(review(201, 4).document.title, "Organization proposal");
  reject(call("proposal", 201), 1, "42501");
});

test("inactive profiles, suspension, revoked membership and inactive organizations deny access", () => {
  reject(call("proposal", 204), 6, "42501");
  reject(call("proposal", 205), 7, "42501");
  reject(call("proposal", 206), 3, "42501");
  const version = review(201, 3).version;
  sql(`delete from public.client_organization_members where profile_id = ${literal(id(3))};`);
  reject(call("proposal", 201, "accept_proposal", version, null, true), 3, "42501");
  assert.deepEqual(counts(), { responses: 0, consents: 0, audit: 0 });
});

test("internal drafts and revisions stay hidden, expired proposals remain read-only", () => {
  reject(call("proposal", 202), 1, "42501");
  reject(call("proposal", 207), 1, "42501");
  const expired = review(203);
  assert.deepEqual(expired.actions, []);
  reject(call("proposal", 203, "accept_proposal", expired.version, null, true), 1, "40001");
});

test("proposal acceptance commits state, exact-version evidence, response and audit together", () => {
  const initial = review();
  const result = json(call("proposal", 200, "accept_proposal", initial.version, "Reviewed", true), id(1));
  assert.equal(result.status, "accepted");
  assert.equal(result.duplicate, false);
  assert.deepEqual(counts(), { responses: 1, consents: 1, audit: 1 });
  const consent = json("select metadata from public.consent_records;");
  assert.equal(consent.version_token, initial.version);
  assert.deepEqual(consent.document, initial.document);
  assert.equal(consent.response_id, result.response_id);
});

test("agreement acceptance records the actor, version and note without inventing a column", () => {
  const initial = review(300, 1, "agreement");
  assert.deepEqual(initial.document_link, { media_file_id: id(400) });
  const result = json(call("agreement", 300, "accept_agreement", initial.version, "Accepted this version", true), id(1));
  const row = json(`select jsonb_build_object('actor', accepted_by, 'accepted', accepted_at is not null) from public.agreements where id = ${literal(id(300))};`);
  assert.deepEqual(row, { actor: id(1), accepted: true });
  assert.equal(result.status, "accepted");
  assert.equal(sql("select document_version from public.consent_records;"), "v1.0");
  assert.equal(review(300, 1, "agreement").responses[0].note, "Accepted this version");
});

test("agreement document and media references are resolved without guessing their type", () => {
  assert.deepEqual(review(302, 1, "agreement").document_link, { document_id: id(401) });
  sql(`insert into public.documents(id) values (${literal(id(400))});`);
  const ambiguous = review(300, 1, "agreement");
  assert.equal(ambiguous.document_link, null);
  assert.equal(ambiguous.actions.includes("accept_agreement"), false);
});

test("acceptance requires an explicit confirmation and change requests require a note", () => {
  const initial = review();
  reject(call("proposal", 200, "accept_proposal", initial.version), 1, "22023");
  reject(call("proposal", 200, "request_proposal_changes", initial.version), 1, "22023");
  reject(call("proposal", 200, "request_proposal_changes", initial.version, "\n\t "), 1, "22023");
  assert.deepEqual(counts(), { responses: 0, consents: 0, audit: 0 });
});

test("content changes invalidate review even if an old trigger fails to update its timestamp", () => {
  const initial = review();
  sql(`update public.proposals set scope = 'Changed scope' where id = ${literal(id(200))};`);
  reject(call("proposal", 200, "accept_proposal", initial.version, null, true), 1, "40001");
  assert.notEqual(review().version, initial.version);
  assert.deepEqual(counts(), { responses: 0, consents: 0, audit: 0 });
});

test("identical retries return the existing response without duplicate acceptance or audit", () => {
  const initial = review();
  const statement = call("proposal", 200, "accept_proposal", initial.version, "Reviewed", true);
  const first = json(statement, id(1));
  const second = json(statement, id(1));
  assert.equal(second.duplicate, true);
  assert.equal(first.response_id, second.response_id);
  reject(call("proposal", 200, "accept_proposal", initial.version, "Different response", true), 1, "40001");
  assert.deepEqual(counts(), { responses: 1, consents: 1, audit: 1 });
});

test("a failure in audit insertion rolls back acceptance and every dependent record", () => {
  const initial = review();
  sql("alter table public.audit_log add constraint fixture_reject_commercial_audit check (action <> 'client_commercial_response');");
  reject(call("proposal", 200, "accept_proposal", initial.version, null, true), 1, "23514");
  assert.equal(sql(`select status from public.proposals where id = ${literal(id(200))};`), "issued");
  assert.deepEqual(counts(), { responses: 0, consents: 0, audit: 0 });
});

test("simultaneous organization responses commit only one decision for the reviewed version", async () => {
  const initial = review(201, 3);
  const execute = actor => new Promise(resolve => {
    const child = spawn("docker", [...dockerArgs, ...psqlArgs()], { env: dockerEnv, stdio: ["pipe", "pipe", "pipe"] });
    let output = "", errors = "";
    child.stdout.on("data", chunk => { output += chunk; });
    child.stderr.on("data", chunk => { errors += chunk; });
    child.once("error", error => resolve({ status: -1, errors: error.message }));
    child.once("close", status => resolve({ status, output, errors }));
    child.stdin.end(`set role authenticated; set request.jwt.claim.sub = ${literal(id(actor))}; ${call("proposal", 201, "accept_proposal", initial.version, null, true)}`);
  });
  const results = await Promise.all([execute(3), execute(4)]);
  assert.equal(results.filter(result => result.status === 0).length, 1);
  assert.match(results.find(result => result.status !== 0).errors, /40001/);
  assert.deepEqual(counts(), { responses: 1, consents: 1, audit: 1 });
});

test("anonymous execution and direct response/business writes are not granted by the candidate", () => {
  const anonymous = rawSql(call("proposal", 200), id(1), "anon");
  assert.notEqual(anonymous.status, 0);
  assert.match(anonymous.stderr, /42501/);
  reject(`update public.proposals set status = 'accepted' where id = ${literal(id(200))};`, 1, "42501");
  reject("delete from public.client_commercial_responses;", 1, "42501");
});

test("agreement questions persist in response history and missing documents cannot be accepted", () => {
  const initial = review(301, 1, "agreement");
  assert.equal(initial.actions.includes("accept_agreement"), false);
  reject(call("agreement", 301, "accept_agreement", initial.version, null, true), 1, "40001");
  const note = "Please provide the document. ' is ordinary text.";
  const result = json(call("agreement", 301, "request_agreement_revision", initial.version, note), id(1));
  assert.equal(result.status, "questions");
  assert.equal(review(301, 1, "agreement").responses[0].note, note);
  assert.deepEqual(counts(), { responses: 1, consents: 0, audit: 1 });
});

test("response history RLS checks current membership after an organization response", () => {
  const initial = review(201, 3);
  json(call("proposal", 201, "accept_proposal", initial.version, null, true), id(3));
  assert.equal(sql("select count(*) from public.client_commercial_responses;", id(3)), "1");
  assert.equal(sql("select count(*) from public.client_commercial_responses;", id(4)), "0");
  sql(`delete from public.client_organization_members where profile_id = ${literal(id(3))};`);
  assert.equal(sql("select count(*) from public.client_commercial_responses;", id(3)), "0");
});

test("read-only access inventories execute and report actual effective grants", () => {
  const before = counts();
  const inventory = json(readFileSync(new URL("../../supabase/baseline/access-inventory.sql", import.meta.url), "utf8"));
  assert.equal(inventory.public_table_access.find(row => row.table === "profiles" && row.role === "authenticated").select, true);
  assert.equal(inventory.public_table_access.find(row => row.table === "profiles" && row.role === "anon").select, false);
  const profiles = json(readFileSync(new URL("../../supabase/baseline/profile-policy-inventory.sql", import.meta.url), "utf8"));
  assert.ok(profiles.policies.some(policy => policy.policyname === "own_profile"));
  assert.ok(Array.isArray(profiles.helpers));
  const business = json(readFileSync(new URL("../../supabase/baseline/project-invoice-access-inventory.sql", import.meta.url), "utf8"));
  assert.ok(business.tables.some(row => row.table === "proposals" && row.role === "authenticated"));
  assert.ok(Object.hasOwn(business, "policies"));
  assert.deepEqual(counts(), before);
});
