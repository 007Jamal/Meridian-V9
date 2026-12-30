import test from "node:test";
import assert from "node:assert/strict";
import { applicationRole, authorizeGlobalPermission, permissionRoleKeys } from "../lib/access-policy.ts";
import { sanitizeSchema } from "../scripts/capture-database-api-baseline.mjs";

const now = Date.parse("2026-01-10T00:00:00Z");
const profile = { role: "staff", employment_status: "active", suspended_at: null };
const grant = { permission_key: "finance.manage", scope_type: "global", grant_type: "temporary", starts_at: "2026-01-01T00:00:00Z", expires_at: "2026-02-01T00:00:00Z", revoked_at: null };
const check = (subject = profile, evidence = {}, permission = "finance.manage") => authorizeGlobalPermission(subject, permission, async () => ({ roleAllowed: false, grants: [], ...evidence }), now);

test("canonical roles and legacy authority aliases have consistent defaults", async () => {
  assert.equal(await check({ ...profile, role: "super_admin" }), true);
  assert.equal(await check({ ...profile, role: "admin" }, {}, "admin.view"), true);
  assert.equal(await check({ ...profile, role: "admin" }), false);
  assert.equal(await check({ ...profile, role: "founder" }), true);
  assert.equal(await check({ ...profile, role: "ceo" }, {}, "admin.view"), true);
  assert.equal(await check({ ...profile, role: "ceo" }), false);
});

test("every authority level is denied when inactive or suspended", async () => {
  for (const role of ["super_admin", "admin", "founder", "ceo", "lead", "staff", "contractor", "client"]) {
    assert.equal(await check({ ...profile, role, employment_status: "inactive" }, { roleAllowed: true, grants: [grant] }), false);
    assert.equal(await check({ ...profile, role, suspended_at: "2026-01-01T00:00:00Z" }, { roleAllowed: true, grants: [grant] }), false);
  }
  assert.equal(await check(null, { roleAllowed: true }), false);
  assert.equal(await check({ role: "founder" }, { roleAllowed: true }), false);
});

test("role mapping preserves legacy lookup keys without inventing unknown authority", async () => {
  for (const role of ["super_admin", "admin", "staff", "client"]) assert.equal(applicationRole(role), role);
  for (const role of ["lead", "contractor"]) assert.equal(applicationRole(role), "staff");
  assert.deepEqual(permissionRoleKeys("ceo"), ["ceo", "admin"]);
  assert.deepEqual(permissionRoleKeys("staff"), ["staff"]);
  assert.deepEqual(permissionRoleKeys("owner"), []);
  assert.equal(await check({ ...profile, role: "owner" }, { roleAllowed: true, grants: [grant] }), false);
  assert.equal(await check({ ...profile, role: "admin" }, { roleAllowed: true }), true);
});

test("Lead, staff and contractor roles acquire no automatic finance authority", async () => {
  for (const role of ["lead", "staff", "contractor"]) assert.equal(await check({ ...profile, role }), false);
  assert.equal(await check(profile, { roleAllowed: true }), true);
});

test("client identities cannot acquire internal Admin authority through global grants", async () => {
  assert.equal(await check({ ...profile, role: "client" }, { roleAllowed: true, grants: [grant] }), false);
  assert.equal(await check({ ...profile, role: "client" }, { roleAllowed: true }, "admin.view"), false);
});

test("grants honor start, exact expiry, revocation and permission scope", async () => {
  assert.equal(await check(profile, { grants: [grant] }), true);
  for (const change of [
    { starts_at: "2026-02-01T00:00:00Z" }, { starts_at: "invalid" },
    { expires_at: new Date(now).toISOString() }, { expires_at: "invalid" },
    { revoked_at: "2026-01-02T00:00:00Z" }, { scope_type: "project" },
    { permission_key: "hr.manage" }, { grant_type: "one_time" }, { grant_type: "conditional" },
  ]) assert.equal(await check(profile, { grants: [{ ...grant, ...change }] }), false, JSON.stringify(change));
  assert.equal(await check(profile, { grants: [{ ...grant, expires_at: null }] }), true);
  assert.equal(await check(profile, { grants: [{ ...grant, starts_at: new Date(now).toISOString() }] }), true);
});

test("overlapping grants do not cause a single-row lookup failure", async () => {
  assert.equal(await check(profile, { grants: [{ ...grant, expires_at: "2026-01-02T00:00:00Z" }, grant, grant] }), true);
});

test("unavailable permission evidence fails closed", async () => {
  assert.equal(await authorizeGlobalPermission(profile, "finance.manage", async () => { throw new Error("database offline"); }, now), false);
});

test("schema export retains contracts while removing business examples and defaults", () => {
  const result = sanitizeSchema({ paths: { "/rpc/check_access": { post: { parameters: [{ in: "body", schema: { properties: { permission: { type: "string", example: "private example" } } } }] } } }, definitions: { records: { description: "private description", properties: { id: { type: "string", format: "uuid", default: "private default", example: "private example" } } } } });
  assert.equal(result.tables.records.columns.id.format, "uuid");
  assert.deepEqual(result.rpc.check_access.arguments.permission, { type: "string" });
  assert.equal(JSON.stringify(result).includes("private"), false);
});

test("only structured foreign-key identifiers are retained from schema descriptions", () => {
  const result = sanitizeSchema({ paths: {}, definitions: { records: { properties: { id: { type: "string", description: "Private text. <fk table='documents' column='id'/> Private text." } } } } });
  assert.deepEqual(result.tables.records.columns.id.foreign_key, { table: "documents", column: "id" });
  assert.equal(JSON.stringify(result).includes("Private text"), false);
});
