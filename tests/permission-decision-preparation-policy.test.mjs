import test from "node:test";
import assert from "node:assert/strict";
import { permissionDecisionEligibility, preparePermissionDecision } from "../lib/permission-decision-preparation-policy.ts";

const base = { requesterId: "requester", approverId: "approver", reviewerId: "approver", status: "pending" };

test("permission decision preparation requires pending status, assigned reviewer and no self-review", () => {
  assert.deepEqual(permissionDecisionEligibility(base), { eligible: true, reason: "" });
  assert.match(permissionDecisionEligibility({ ...base, requesterId: "approver" }).reason, /cannot review your own/);
  assert.match(permissionDecisionEligibility({ ...base, approverId: null }).reason, /No current approver is assigned/);
  assert.match(permissionDecisionEligibility({ ...base, approverId: "another" }).reason, /not the current assigned approver/);
  assert.match(permissionDecisionEligibility({ ...base, status: "approved" }).reason, /only while its status is pending/);
  assert.equal(permissionDecisionEligibility({ ...base, status: " PENDING " }).eligible, true);
  assert.equal(permissionDecisionEligibility({ ...base, reviewerId: null }).eligible, false);
});

test("permission decision drafts require an eligible recommendation and bounded reason", () => {
  assert.equal(preparePermissionDecision({ eligible: false, decision: "approve", reason: "A sufficient reason." }).ok, false);
  assert.equal(preparePermissionDecision({ eligible: true, decision: null, reason: "A sufficient reason." }).ok, false);
  assert.equal(preparePermissionDecision({ eligible: true, decision: "approve", reason: "too short" }).ok, false);
  assert.equal(preparePermissionDecision({ eligible: true, decision: "decline", reason: "x".repeat(1001) }).ok, false);
  assert.deepEqual(preparePermissionDecision({ eligible: true, decision: "decline", reason: "  The assignment does not require this access.  " }), {
    ok: true,
    draft: { decision: "decline", reason: "The assignment does not require this access." },
  });
});
