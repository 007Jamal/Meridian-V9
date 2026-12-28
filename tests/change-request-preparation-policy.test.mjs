import test from "node:test";
import assert from "node:assert/strict";
import { prepareClientChangeRequest } from "../lib/change-request-preparation-policy.ts";

const base = { title: "Add reporting", description: "Please add a reporting screen to the project.", reason: "We need to review outcomes.", scopeImpact: "may_change", costImpact: "unknown", timelineImpact: "may_change" };

test("change request preparation preserves reviewed scope, cost, timing and reason without side effects", () => {
  assert.deepEqual(prepareClientChangeRequest(base), { ok: true, draft: { ...base } });
});

test("change request preparation enforces field bounds and valid impact values", () => {
  assert.equal(prepareClientChangeRequest({ ...base, title: "  " }).ok, false);
  assert.equal(prepareClientChangeRequest({ ...base, description: "short" }).ok, false);
  assert.equal(prepareClientChangeRequest({ ...base, reason: "x".repeat(2001) }).ok, false);
  assert.equal(prepareClientChangeRequest({ ...base, costImpact: "approved" }).ok, false);
});
