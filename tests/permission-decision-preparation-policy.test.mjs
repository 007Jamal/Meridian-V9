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
  const input = { eligible: true, decision: "decline", reason: "  The assignment does not require this access.  ", scopeReviewed: true, durationReviewed: true };
  assert.equal(preparePermissionDecision({ ...input, eligible: false }).ok, false);
  assert.equal(preparePermissionDecision({ ...input, decision: null }).ok, false);
  assert.equal(preparePermissionDecision({ ...input, reason: "too short" }).ok, false);
  assert.equal(preparePermissionDecision({ ...input, reason: "x".repeat(1001) }).ok, false);
  assert.match(preparePermissionDecision({ ...input, scopeReviewed: false }).error, /exact requested permission and scope/);
  assert.match(preparePermissionDecision({ ...input, durationReviewed: false }).error, /requested start and expiry/);
  assert.deepEqual(preparePermissionDecision(input), {
    ok: true,
    draft: { decision: "decline", reason: "The assignment does not require this access.", scopeReviewed: true, durationReviewed: true },
  });
});
