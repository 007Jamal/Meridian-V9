import test from "node:test";
import assert from "node:assert/strict";
import { adminProjectChangeRequest, projectChangeRequestResponseEligible, projectChangeRequestsForResponse } from "../lib/admin-change-request-policy.ts";

const projectId = "00000000-0000-4000-8000-000000000001";
const id = "00000000-0000-4000-8000-000000000002";

test("Admin change request projection keeps only safe client request and response fields", () => {
  const record = adminProjectChangeRequest({ id, project_id: projectId, title: "Extend scope", description: "Add a reporting screen.", reason: "We need another view.", status: "under_review", client_facing_message: "We are reviewing this request.", internal_notes: "private", cost_impact: "9007199254740993.99", approved_by: projectId, created_at: "2026-02-01T00:00:00Z", updated_at: null }, projectId);
  assert.deepEqual(record, { id, title: "Extend scope", description: "Add a reporting screen.", reason: "We need another view.", status: "under_review", clientMessage: "We are reviewing this request.", createdAt: "2026-02-01T00:00:00Z", updatedAt: null });
  assert.equal("internalNotes" in record, false);
  assert.equal("costImpact" in record, false);
  assert.equal("approvedBy" in record, false);
});

test("wrong-project and malformed change request records fail closed", () => {
  assert.throws(() => adminProjectChangeRequest({ id, project_id: "00000000-0000-4000-8000-000000000003", title: "Extend scope", description: "Add reporting." }, projectId));
  assert.throws(() => adminProjectChangeRequest({ id, project_id: projectId, title: "", description: "Add reporting." }, projectId));
});

test("only open client change requests can enter a response preparation", () => {
  const requests = [
    { id, status: "submitted" },
    { id: "00000000-0000-4000-8000-000000000003", status: "under_review" },
    { id: "00000000-0000-4000-8000-000000000004", status: "needs_information" },
    { id: "00000000-0000-4000-8000-000000000005", status: "approved" },
    { id: "00000000-0000-4000-8000-000000000006", status: "implemented" },
    { id: "00000000-0000-4000-8000-000000000007", status: "declined" },
  ];
  assert.deepEqual(projectChangeRequestsForResponse(requests), requests.slice(0, 3));
  assert.equal(projectChangeRequestResponseEligible("needs_information"), true);
  assert.equal(projectChangeRequestResponseEligible("approved"), false);
  assert.equal(projectChangeRequestResponseEligible(null), false);
});
