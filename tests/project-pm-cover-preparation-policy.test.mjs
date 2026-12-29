import test from "node:test";
import assert from "node:assert/strict";
import { prepareProjectPmCover } from "../lib/project-pm-cover-preparation-policy.ts";

const primary = "00000000-0000-4000-8000-000000000001";
const backup = "00000000-0000-4000-8000-000000000002";
const candidateIds = [primary, backup];
const base = { candidateIds, primaryPmId: primary, backupPmId: backup, startDate: "2026-06-10", endDate: "2026-06-20", availabilityAvailable: false, leaveRecords: [], rationale: "Coverage roles need review for the delivery period." };
const prepare = (overrides = {}) => prepareProjectPmCover({ ...base, ...overrides });

test("PM cover preparation permits a distinct swap using only current project references", () => {
  assert.deepEqual(prepare({ primaryPmId: backup, backupPmId: primary }), {
    ok: true,
    draft: { primaryPmId: backup, backupPmId: primary, startDate: base.startDate, endDate: base.endDate, primaryAvailability: "not_checked", backupAvailability: "not_checked", rationale: base.rationale },
  });
});

test("PM cover preparation reports approved leave overlap for its proposed date range", () => {
  const leaveRecords = [{ profile_id: primary, start_date: "2026-06-01", end_date: "2026-06-10", status: "approved" }];
  const result = prepare({ availabilityAvailable: true, leaveRecords });
  assert.equal(result.ok, true);
  if (result.ok) {
    assert.equal(result.draft.primaryAvailability, "approved_leave_recorded");
    assert.equal(result.draft.backupAvailability, "no_approved_leave_record_found");
  }
  const outsidePeriod = prepare({ startDate: "2026-06-11", availabilityAvailable: true, leaveRecords });
  assert.equal(outsidePeriod.ok, true);
  if (outsidePeriod.ok) assert.equal(outsidePeriod.draft.primaryAvailability, "no_approved_leave_record_found");
});

test("unavailable HR evidence stays explicitly unchecked and cannot be smuggled into review", () => {
  assert.equal(prepare({ availabilityAvailable: false, leaveRecords: [{ profile_id: primary }] }).ok, false);
  assert.equal(prepare({ availabilityAvailable: true, leaveRecords: [{ profile_id: "00000000-0000-4000-8000-000000000003", start_date: "2026-06-10", end_date: "2026-06-12", status: "approved" }] }).ok, false);
});

test("PM cover preparation permits an unassigned backup but rejects unknown or duplicate people", () => {
  assert.equal(prepare({ candidateIds: [primary], backupPmId: null }).ok, true);
  assert.equal(prepare({ primaryPmId: backup, backupPmId: backup }).ok, false);
  assert.equal(prepare({ primaryPmId: "00000000-0000-4000-8000-000000000003" }).ok, false);
  assert.equal(prepare({ candidateIds: [primary, primary] }).ok, false);
});

test("PM cover preparation requires an ordered date period and bounded rationale", () => {
  assert.equal(prepare({ startDate: "2026-06-30", endDate: "2026-06-01" }).ok, false);
  assert.equal(prepare({ startDate: "2026-02-30" }).ok, false);
  assert.equal(prepare({ rationale: "short" }).ok, false);
  assert.equal(prepare({ rationale: "x".repeat(601) }).ok, false);
});
