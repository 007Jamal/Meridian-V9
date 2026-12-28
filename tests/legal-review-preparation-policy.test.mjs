import test from "node:test";
import assert from "node:assert/strict";
import { prepareLegalReview } from "../lib/legal-review-preparation-policy.ts";

const items = [
  { id: "terms_indemnity", area: "terms", label: "Review indemnity and liability" },
  { id: "privacy_scope", area: "privacy", label: "Check collection and retention" },
];

test("legal review preparation accepts bounded counsel-readiness labels without approval state", () => {
  assert.deepEqual(prepareLegalReview({ items, statesById: { terms_indemnity: "ready_for_counsel", privacy_scope: "business_detail_needed" } }), {
    ok: true,
    draft: { terms_indemnity: "ready_for_counsel", privacy_scope: "business_detail_needed" },
  });
});

test("legal review preparation rejects incomplete, unknown or malformed checklist state", () => {
  assert.equal(prepareLegalReview({ items, statesById: { terms_indemnity: "ready_for_counsel" } }).ok, false);
  assert.equal(prepareLegalReview({ items, statesById: { terms_indemnity: "approved", privacy_scope: "not_reviewed" } }).ok, false);
  assert.equal(prepareLegalReview({ items: [{ ...items[0], id: "bad id" }], statesById: { "bad id": "not_reviewed" } }).ok, false);
  assert.equal(prepareLegalReview({ items: [{ ...items[0], area: "finance" }], statesById: { terms_indemnity: "not_reviewed" } }).ok, false);
});
