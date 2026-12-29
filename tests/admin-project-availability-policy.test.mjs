import test from "node:test";
import assert from "node:assert/strict";
import { adminProjectPmAvailability } from "../lib/admin-project-availability-policy.ts";

const pm = "00000000-0000-4000-8000-000000000001";
const other = "00000000-0000-4000-8000-000000000002";
const today = "2026-03-12";

test("PM availability reports only an approved leave overlap, never an availability guarantee", () => {
  assert.deepEqual(adminProjectPmAvailability(null, [], today), { state: "unassigned" });
  assert.deepEqual(adminProjectPmAvailability(pm, [{ profile_id: pm, start_date: "2026-03-10", end_date: "2026-03-14", status: "approved" }], today), { state: "approved_leave_recorded" });
  assert.deepEqual(adminProjectPmAvailability(pm, [{ profile_id: pm, start_date: "2026-03-10", end_date: "2026-03-14", status: "approved" }], "2026-03-14", "2026-03-20"), { state: "approved_leave_recorded" });
  assert.deepEqual(adminProjectPmAvailability(pm, [{ profile_id: pm, start_date: "2026-03-10", end_date: "2026-03-14", status: "approved" }], "2026-03-15", "2026-03-20"), { state: "no_approved_leave_record_found" });
  assert.deepEqual(adminProjectPmAvailability(pm, [{ profile_id: pm, start_date: "2026-03-10", end_date: "2026-03-14", status: "pending" }], today), { state: "no_approved_leave_record_found" });
  assert.deepEqual(adminProjectPmAvailability(pm, [], today), { state: "no_approved_leave_record_found" });
});

test("malformed and foreign leave records fail closed", () => {
  assert.throws(() => adminProjectPmAvailability(pm, [{ profile_id: other, start_date: "2026-03-10", end_date: "2026-03-14", status: "approved" }], today));
  assert.throws(() => adminProjectPmAvailability(pm, [{ profile_id: pm, start_date: "2026-03-15", end_date: "2026-03-14", status: "approved" }], today));
  assert.throws(() => adminProjectPmAvailability(pm, [{ profile_id: pm, start_date: "2026-02-30", end_date: "2026-03-14", status: "approved" }], today));
  assert.throws(() => adminProjectPmAvailability(pm, [], "2026-03-20", "2026-03-10"));
  assert.throws(() => adminProjectPmAvailability(pm, Array(101).fill({ profile_id: pm, start_date: "2026-03-10", end_date: "2026-03-14", status: "approved" }), today));
});
