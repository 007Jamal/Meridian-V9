import test from "node:test";
import assert from "node:assert/strict";
import { accountDetails, accountPreferences, clientBooking, clientDocument, clientSlot, consultationDateInTimezone, documentOwnerFilter, ownsClientDocument, prepareConsultation, preparePreferences, prepareProfile } from "../lib/portal-account-policy.ts";
const id = n => `00000000-0000-4000-8000-${String(n).padStart(12, "0")}`;
const scope = { userId: id(2), organizations: [id(1100)], projects: [id(950)] };
test("document ownership distinguishes organization membership from direct and project ownership", () => {
  const direct = { owner_profile_id: id(2), client_organization_id: null, project_id: null };
  assert.equal(ownsClientDocument(direct, scope), true);
  assert.equal(ownsClientDocument({ ...direct, owner_profile_id: id(1), project_id: id(950) }, scope), true);
  assert.equal(ownsClientDocument({ ...direct, owner_profile_id: id(1), client_organization_id: id(1100) }, scope), true);
  assert.equal(ownsClientDocument({ ...direct, client_organization_id: id(1101), project_id: id(950) }, scope), false);
  assert.equal(ownsClientDocument({ email: "same@example.invalid" }, scope), false);
  assert.throws(() => documentOwnerFilter({ ...scope, projects: ["invalid)"] }));
  assert.match(documentOwnerFilter(scope), /client_organization_id\.is\.null/);
});
test("document projections require explicit client sharing and exclude storage paths, metadata and actors", () => {
  const record = { id: id(1400), visibility: "client", status: "active", version_number: 2, title: "Scope", storage_path: "SECRET", metadata: { private: "SECRET" }, created_by: "SECRET", media_file_id: "SECRET" };
  assert.equal(clientDocument(record).version, 2);
  assert.equal(JSON.stringify(clientDocument(record)).includes("SECRET"), false);
  for (const fields of [{ visibility: null }, { visibility: "internal" }, { status: "draft" }, { version_number: null }, { version_number: 0 }]) assert.throws(() => clientDocument({ ...record, ...fields }));
});
test("booking projections require the account id and never expose email-based guest ownership or raw routing", () => {
  const record = { id: id(1500), client_id: id(2), type: "internal_finance_call", status: "route_to_founder", email: "SECRET", notes: "SECRET", paystack_reference: "SECRET", submitter_ip: "SECRET" };
  const result = clientBooking(record, id(2));
  assert.equal(result.title, "Meridian booking"); assert.equal(result.status, "Update pending");
  assert.equal(JSON.stringify(result).includes("SECRET"), false);
  assert.throws(() => clientBooking({ ...record, client_id: null }, id(2)));
  assert.throws(() => clientSlot({ id: id(1600), start_time: "bad", end_time: "bad" }));
  assert.throws(() => clientSlot({ id: id(1600), start_time: "2030-01-01T12:00:00Z", end_time: "2030-01-01T11:00:00Z" }));
});
test("account projection and preparation cannot supply identity, roles or delivery overrides", () => {
  assert.deepEqual(accountDetails({ id: id(2), full_name: "Client", username: "client", email: "client@example.invalid", role: "SECRET" }, id(2)), { name: "Client", username: "client", email: "client@example.invalid" });
  assert.throws(() => accountDetails({ id: id(1) }, id(2)));
  assert.deepEqual(accountPreferences({ profile_id: id(2), in_app_enabled: true, email_enabled: false, urgent_email_enabled: true }, id(2)), { inApp: true, email: false });
  assert.throws(() => accountPreferences({ profile_id: id(2), in_app_enabled: "true", email_enabled: false }, id(2)));
  assert.equal(prepareProfile({ name: " A ", username: "bad user" }).ok, false);
  assert.deepEqual(prepareProfile({ name: " Client Name ", username: " client_2 " }).draft, { name: "Client Name", username: "client_2" });
  assert.equal(preparePreferences({ inApp: null, email: true }).ok, false);
  assert.deepEqual(preparePreferences({ inApp: false, email: false }).draft, { inApp: false, email: false });
});
test("consultation preparation validates calendar dates in the selected time zone without reserving a slot", () => {
  const now = new Date("2026-01-01T23:30:00Z");
  assert.equal(consultationDateInTimezone(now, "Africa/Lagos"), "2026-01-02");
  assert.equal(consultationDateInTimezone(now, "America/New_York"), "2026-01-01");
  assert.equal(consultationDateInTimezone(now, "invalid/timezone"), null);
  const fields = { purpose: "consultation", date: "2026-01-02", time: "morning", timezone: "Africa/Lagos", message: "Discuss our new website." };
  assert.equal(prepareConsultation(fields, now).ok, true);
  for (const change of [{ date: "2026-01-01" }, { date: "2026-02-30" }, { timezone: "invalid/timezone" }, { timezone: "" }, { purpose: "activate_project" }, { time: "25:00" }, { message: "short" }]) assert.equal(prepareConsultation({ ...fields, ...change }, now).ok, false);
  const result = prepareConsultation(fields, now);
  assert.equal(Object.hasOwn(result.draft, "availability_id"), false);
  assert.equal(Object.hasOwn(result.draft, "amount"), false);
  assert.equal(prepareConsultation({ ...fields, date: "2026-01-01", timezone: "America/New_York" }, now).ok, true);
});
