import test from "node:test";
import assert from "node:assert/strict";
import { prepareReconciliationInvestigation } from "../lib/reconciliation-investigation-preparation-policy.ts";

const id = "00000000-0000-4000-8000-000000000001";
const other = "00000000-0000-4000-8000-000000000002";
const valid = { recordIds: [id], recordId: id, category: "amount_currency", rationale: "The provider and invoice amounts still need an exact comparison.", nextAction: "Compare signed event facts to the trusted payment attempt." };

test("reconciliation investigation preparation reviews scoped evidence without declaring a match", () => {
  const result = prepareReconciliationInvestigation(valid);
  assert.equal(result.ok, true);
  assert.deepEqual(result.draft, { recordId: id, category: "amount_currency", rationale: "The provider and invoice amounts still need an exact comparison.", nextAction: "Compare signed event facts to the trusted payment attempt." });
});

test("reconciliation investigation preparation rejects foreign records, unsupported areas and incomplete notes", () => {
  assert.equal(prepareReconciliationInvestigation({ ...valid, recordId: other }).ok, false);
  assert.equal(prepareReconciliationInvestigation({ ...valid, recordIds: [id, id] }).ok, false);
  assert.equal(prepareReconciliationInvestigation({ ...valid, category: "settle_payment" }).ok, false);
  assert.equal(prepareReconciliationInvestigation({ ...valid, rationale: "short" }).ok, false);
  assert.equal(prepareReconciliationInvestigation({ ...valid, nextAction: "no" }).ok, false);
});
