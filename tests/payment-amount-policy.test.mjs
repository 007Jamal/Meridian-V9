import test from "node:test";
import assert from "node:assert/strict";
import { paymentAmountMinorUnits } from "../lib/payment-amount-policy.ts";

test("converts exact invoice decimal strings to minor units without float rounding", () => {
  assert.deepEqual(paymentAmountMinorUnits("1234.50", "NGN", 2), { ok: true, amountMinor: 123450, currency: "NGN" });
  assert.deepEqual(paymentAmountMinorUnits("0.01", "NGN", 2), { ok: true, amountMinor: 1, currency: "NGN" });
  assert.deepEqual(paymentAmountMinorUnits("100", "JPY", 0), { ok: true, amountMinor: 100, currency: "JPY" });
  assert.deepEqual(paymentAmountMinorUnits("1.2300", "USD", 2), { ok: true, amountMinor: 123, currency: "USD" });
});

test("rejects values that cannot safely or exactly become provider minor units", () => {
  assert.deepEqual(paymentAmountMinorUnits("1.001", "NGN", 2), { ok: false, reason: "unsupported-precision" });
  assert.deepEqual(paymentAmountMinorUnits("0", "NGN", 2), { ok: false, reason: "zero-amount" });
  assert.deepEqual(paymentAmountMinorUnits("90071992547409.92", "NGN", 2), { ok: false, reason: "unsafe-amount" });
  assert.deepEqual(paymentAmountMinorUnits("1e3", "NGN", 2), { ok: false, reason: "invalid-amount" });
  assert.deepEqual(paymentAmountMinorUnits(12.34, "NGN", 2), { ok: false, reason: "invalid-amount" });
  assert.deepEqual(paymentAmountMinorUnits("12.34", "ngn", 2), { ok: false, reason: "invalid-currency" });
  assert.deepEqual(paymentAmountMinorUnits("12.34", "NGN", 7), { ok: false, reason: "invalid-scale" });
});
