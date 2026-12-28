import { test } from "node:test";
import assert from "node:assert/strict";
import { checkAccess } from "../scripts/check-supabase-access.mjs";

const env = { NEXT_PUBLIC_SUPABASE_URL: "https://example.supabase.co", SUPABASE_SERVICE_ROLE_KEY: "test-only-secret" };
const admin = { http: 404, error: "user_not_found", empty: false };

test("missing bindings and unsafe project URLs prevent credential transmission", () => {
  const unexpected = () => assert.fail("A request must not be sent");
  assert.equal(checkAccess({}, unexpected).diagnosis, "missing_api_binding");
  for (const url of ["not a URL", "http://example.supabase.co", "https://user:password@example.supabase.co", "https://example.supabase.co?token=value"]) {
    assert.equal(checkAccess({ ...env, NEXT_PUBLIC_SUPABASE_URL: url }, unexpected).diagnosis, "invalid_project_url");
  }
});

test("valid Auth administrator credentials and database denial are diagnosed separately", () => {
  const calls = [];
  const result = checkAccess(env, (base, key, path) => {
    calls.push(path);
    assert.equal(key, env.SUPABASE_SERVICE_ROLE_KEY);
    if (path.startsWith("/auth/")) return admin;
    assert.match(path, /^\/rest\/v1\/[a-z_]+\?select=id&limit=0$/);
    return { http: 403, error: "42501", empty: false, message: "private provider details" };
  });
  assert.equal(calls.length, 9);
  assert.equal(result.ok, false);
  assert.equal(result.admin_identity_verified, true);
  assert.equal(result.diagnosis, "valid_admin_credential_database_access_denied");
  assert.equal(JSON.stringify(result).includes(env.SUPABASE_SERVICE_ROLE_KEY), false);
  assert.equal(JSON.stringify(result).includes("private provider details"), false);
});

test("table availability alone does not verify administrator identity", () => {
  const result = checkAccess(env, (_, __, path) => path.startsWith("/auth/") ? { http: 401, error: "no_authorization" } : { http: 200, empty: true });
  assert.equal(result.ok, false);
  assert.equal(result.diagnosis, "access_not_established");
});

test("successful checks require an empty result for every zero-row read", () => {
  const send = (_, __, path) => path.startsWith("/auth/") ? admin : { http: 200, empty: true };
  assert.equal(checkAccess(env, send).diagnosis, "checked_reads_available");
  assert.equal(checkAccess(env, send).ok, true);
  const unexpected = (_, __, path) => path.includes("proposals?") ? { http: 200, empty: false } : send(_, __, path);
  assert.equal(checkAccess(env, unexpected).ok, false);
});

test("network failure does not get mislabeled as a database permission denial", () => {
  const result = checkAccess(env, () => ({ http: null, error: "transport_failure", empty: false }));
  assert.equal(result.ok, false);
  assert.equal(result.diagnosis, "access_not_established");
});
