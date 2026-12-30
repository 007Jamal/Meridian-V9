import test from "node:test";
import assert from "node:assert/strict";
import { processVerifiedPaymentSettlement } from "../lib/payment-settlement-service.ts";

const charge = {
  provider: "bachs",
  eventType: "collection.succeeded",
  providerTransactionId: "collection_90210",
  reference: "invoice_ref_2026",
  amountMinor: 7850,
  currency: "NGN",
};
const attempt = {
  id: "82e1bdb3-8651-43f5-9a68-fd1717e4f512",
  provider: "bachs",
  invoiceId: "31ce4af6-31bb-4f25-9ca1-6b98fe6d28af",
  reference: charge.reference,
  amountMinor: charge.amountMinor,
  currency: charge.currency,
};

function store(overrides = {}) {
  const calls = { lookup: [], settle: [] };
  return {
    calls,
    async findAttemptByReference(provider, reference) {
      calls.lookup.push({ provider, reference });
      return attempt;
    },
    async applyVerifiedChargeAtomically(input) {
      calls.settle.push(input);
      return "applied";
    },
    ...overrides,
  };
}

test("normalizes a verified Bachs collection into the shared atomic settlement contract", async () => {
  const repository = store();
  assert.deepEqual(await processVerifiedPaymentSettlement({ charge, store: repository }), { kind: "applied" });
  assert.deepEqual(repository.calls.lookup, [{ provider: "bachs", reference: attempt.reference }]);
  assert.deepEqual(repository.calls.settle, [{
    attemptId: attempt.id,
    invoiceId: attempt.invoiceId,
    provider: "bachs",
    providerEventId: "collection_90210",
    eventType: "collection.succeeded",
    reference: attempt.reference,
    amountMinor: 7850,
    currency: "NGN",
  }]);
});

test("does not settle when the trusted attempt belongs to a different provider", async () => {
  const repository = store({ async findAttemptByReference() { return { ...attempt, provider: "paystack" }; } });
  assert.deepEqual(await processVerifiedPaymentSettlement({ charge, store: repository }), { kind: "attempt_invalid" });
  assert.deepEqual(repository.calls.settle, []);
});

test("rejects provider/event mismatches and malformed provider event identifiers", async () => {
  const repository = store();
  assert.deepEqual(await processVerifiedPaymentSettlement({ charge: { ...charge, eventType: "charge.success" }, store: repository }), { kind: "invalid_charge" });
  assert.deepEqual(await processVerifiedPaymentSettlement({ charge: { ...charge, providerTransactionId: "bad event id" }, store: repository }), { kind: "invalid_charge" });
  assert.deepEqual(repository.calls.lookup, []);
  assert.deepEqual(repository.calls.settle, []);
});

test("maps an unavailable lookup and unknown atomic outcome to unavailable", async () => {
  const lookupFailure = store({ async findAttemptByReference() { throw new Error("offline"); } });
  assert.deepEqual(await processVerifiedPaymentSettlement({ charge, store: lookupFailure }), { kind: "unavailable" });
  const unknownOutcome = store({ async applyVerifiedChargeAtomically() { return "settled-ish"; } });
  assert.deepEqual(await processVerifiedPaymentSettlement({ charge, store: unknownOutcome }), { kind: "unavailable" });
});
