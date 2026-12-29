import test from "node:test";
import assert from "node:assert/strict";
import { legalReviewDraftMarkdown, prepareLegalReview } from "../lib/legal-review-preparation-policy.ts";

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

test("counsel review export includes checklist states and cannot claim legal approval", () => {
  const prepared = prepareLegalReview({ items, statesById: { terms_indemnity: "ready_for_counsel", privacy_scope: "business_detail_needed" } });
  assert.equal(prepared.ok, true);
  if (!prepared.ok) return;
  const markdown = legalReviewDraftMarkdown(items, prepared.draft, { indemnificationDraft: "Supplied indemnity draft text.", sourceLabel: "Terms template, section 14" });
  assert.match(markdown, /Internal preparation only/);
  assert.match(markdown, /not legal advice, legal approval, publication, client consent/);
  assert.match(markdown, /Supplied indemnification draft for counsel review/);
  assert.match(markdown, /Source: Terms template, section 14/);
  assert.match(markdown, /> Supplied indemnity draft text\./);
  assert.match(markdown, /not approved or effective terms/);
  assert.match(markdown, /Terms: Review indemnity and liability/);
  assert.match(markdown, /Preparation state: Ready for qualified counsel/);
  assert.match(markdown, /Privacy: Check collection and retention/);
  assert.match(markdown, /Preparation state: Meridian details needed/);
});
