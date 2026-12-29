import test from "node:test";
import assert from "node:assert/strict";
import { adminReconciliationRecord } from "../lib/admin-reconciliation-policy.ts";

const id = "00000000-0000-4000-8000-000000000001";

test("reconciliation projection contains only record links, status, and dates", () => {
  const row = adminReconciliationRecord({ id, payment_id: id, provider_event_id: "private-event", expected_amount: "9007199254740993.01", provider_amount: "1", notes: "private note", resolved_by: id, reconciliation_status: "matched", created_at: "2026-02-01T00:00:00Z", resolved_at: null });
  assert.deepEqual(row, { id, paymentId: id, status: "matched", createdAt: "2026-02-01T00:00:00Z", resolvedAt: null });
  assert.equal("expectedAmount" in row, false);
  assert.equal("providerAmount" in row, false);
  assert.equal("notes" in row, false);
  assert.equal("resolvedBy" in row, false);
});

test("malformed reconciliation identities and timestamps fail closed", () => {
  assert.throws(() => adminReconciliationRecord({ id: "bad", payment_id: id }));
  assert.throws(() => adminReconciliationRecord({ id, payment_id: "bad" }));
  assert.throws(() => adminReconciliationRecord({ id, payment_id: null, reconciliation_status: "pending", created_at: "bad", resolved_at: null }));
  assert.throws(() => adminReconciliationRecord({ id, payment_id: null, reconciliation_status: "matched", created_at: "2026-02-01T00:00:00Z", resolved_at: "yesterday" }));
  assert.throws(() => adminReconciliationRecord({ id, payment_id: null, reconciliation_status: "matched", created_at: "2026-02-30T00:00:00Z", resolved_at: null }));
  assert.throws(() => adminReconciliationRecord({ id, payment_id: null, reconciliation_status: "matched", created_at: "2026-02-01T24:00:00Z", resolved_at: null }));
  assert.deepEqual(adminReconciliationRecord({ id, payment_id: null, reconciliation_status: " ", created_at: "2026-02-01T00:00:00.125Z", resolved_at: null }), { id, paymentId: null, status: "Status not recorded", createdAt: "2026-02-01T00:00:00.125Z", resolvedAt: null });
});
