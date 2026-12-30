import test from "node:test";
import assert from "node:assert/strict";
import { adminPaymentRecord } from "../lib/admin-payment-policy.ts";

const id = "00000000-0000-4000-8000-000000000001";

test("Admin payment projection retains linked record context and omits provider payload", () => {
  const row = adminPaymentRecord({ id, invoice_id: id, milestone_id: null, amount: "9007199254740993.01", currency: "NGN", provider: "paystack", status: "success", created_at: "2026-01-01T00:00:00Z", paid_at: "bad", provider_reference: "PAYSTACK-SECRET", metadata: { customer: "PRIVATE" }, failure_reason: "PRIVATE-FAILURE" });
  assert.deepEqual(row, { id, invoiceId: id, milestoneId: null, amount: "9007199254740993.01", currency: "NGN", provider: "paystack", status: "success", createdAt: "2026-01-01T00:00:00Z", paidAt: null });
  assert.equal("providerReference" in row, false);
  assert.equal("metadata" in row, false);
  assert.equal("failureReason" in row, false);
});

test("malformed payment identity or relationship keys fail closed", () => {
  assert.throws(() => adminPaymentRecord({ id: "bad" }));
  assert.throws(() => adminPaymentRecord({ id, invoice_id: "bad" }));
});
