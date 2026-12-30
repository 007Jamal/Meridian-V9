import test from "node:test";
import assert from "node:assert/strict";
import { processVerifiedPaystackSettlement } from "../lib/payment-settlement-service.ts";

const charge = { event: "charge.success", providerTransactionId: 41823, amountMinor: 7850, currency: "NGN", reference: "invoice_ref_2026" };
const attempt = { id: "82e1bdb3-8651-43f5-9a68-fd1717e4f512", provider: "paystack", invoiceId: "31ce4af6-31bb-4f25-9ca1-6b98fe6d28af", reference: charge.reference, amountMinor: charge.amountMinor, currency: charge.currency };

function store(overrides = {}) {
  const calls = { lookup: 0, settle: [] };
  return {
    calls,
    async findAttemptByReference(provider, reference) { calls.lookup += 1; assert.equal(provider, "paystack"); assert.equal(reference, attempt.reference); return attempt; },
    async applyVerifiedChargeAtomically(input) { calls.settle.push(input); return "applied"; },
    ...overrides,
  };
}

test("matches verified charge facts and delegates them to the atomic store", async () => {
  const repository = store();
  assert.deepEqual(await processVerifiedPaystackSettlement({ charge, store: repository }), { kind: "applied" });
  assert.equal(repository.calls.lookup, 1);
  assert.deepEqual(repository.calls.settle, [{ attemptId: attempt.id, invoiceId: attempt.invoiceId, provider: "paystack", providerEventId: "41823", eventType: "charge.success", reference: attempt.reference, amountMinor: 7850, currency: "NGN" }]);
});

test("does not look up an attempt when the upstream charge facts are invalid", async () => {
  const repository = store();
  assert.deepEqual(await processVerifiedPaystackSettlement({ charge: { ...charge, amountMinor: 0 }, store: repository }), { kind: "invalid_charge" });
  assert.equal(repository.calls.lookup, 0);
  assert.equal(repository.calls.settle.length, 0);
});

test("does not call the atomic store for an unmatched attempt or changed amount", async () => {
  const missing = store({ async findAttemptByReference() { this.calls.lookup += 1; return null; } });
  assert.deepEqual(await processVerifiedPaystackSettlement({ charge, store: missing }), { kind: "attempt_not_found" });
  const mismatched = store({ async findAttemptByReference() { this.calls.lookup += 1; return { ...attempt, amountMinor: attempt.amountMinor + 1 }; } });
  assert.deepEqual(await processVerifiedPaystackSettlement({ charge, store: mismatched }), { kind: "payment_mismatch", reason: "amount-mismatch" });
  assert.equal(missing.calls.settle.length + mismatched.calls.settle.length, 0);
});

test("reports duplicate, conflict and unavailable transaction outcomes without claiming success", async () => {
  for (const outcome of ["duplicate", "conflict", "unavailable"]) {
    const repository = store({ async applyVerifiedChargeAtomically() { return outcome; } });
    assert.deepEqual(await processVerifiedPaystackSettlement({ charge, store: repository }), { kind: outcome });
  }
});

test("fails closed when the atomic settlement adapter returns an unknown runtime value", async () => {
  const repository = store({ async applyVerifiedChargeAtomically() { return "settled-ish"; } });
  assert.deepEqual(await processVerifiedPaystackSettlement({ charge, store: repository }), { kind: "unavailable" });
});

test("fails closed when a trusted attempt has invalid identity or the adapter fails", async () => {
  const invalid = store({ async findAttemptByReference() { this.calls.lookup += 1; return { ...attempt, invoiceId: "not-a-uuid" }; } });
  assert.deepEqual(await processVerifiedPaystackSettlement({ charge, store: invalid }), { kind: "attempt_invalid" });
  const failedLookup = store({ async findAttemptByReference() { throw new Error("offline"); } });
  assert.deepEqual(await processVerifiedPaystackSettlement({ charge, store: failedLookup }), { kind: "unavailable" });
});
