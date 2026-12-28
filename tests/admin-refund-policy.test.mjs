import test from "node:test";
import assert from "node:assert/strict";
import { adminRefundRecord } from "../lib/admin-refund-policy.ts";

const id = "00000000-0000-4000-8000-000000000001";

test("Admin refund projection preserves review fields but omits provider and actor evidence", () => {
  const row = adminRefundRecord({ id, payment_id: id, amount: "9007199254740993.01", currency: "NGN", status: "pending_approval", reason: "Duplicate charge", created_at: "2026-01-01T00:00:00Z", approved_at: null, processed_at: null, requested_by: "REQUESTER-SECRET", approved_by: "APPROVER-SECRET", provider_reference: "PROVIDER-SECRET" });
  assert.deepEqual(row, { id, paymentId: id, amount: "9007199254740993.01", currency: "NGN", status: "pending_approval", reason: "Duplicate charge", createdAt: "2026-01-01T00:00:00Z", approvedAt: null, processedAt: null });
  assert.equal("providerReference" in row, false);
  assert.equal("requestedBy" in row, false);
  assert.equal("approvedBy" in row, false);
});

test("malformed refund identity and payment link fail closed", () => {
  assert.throws(() => adminRefundRecord({ id: "bad", payment_id: id }));
  assert.throws(() => adminRefundRecord({ id, payment_id: "bad" }));
});
