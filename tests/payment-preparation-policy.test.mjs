import test from "node:test";
import assert from "node:assert/strict";
import { checkoutReview } from "../lib/payment-preparation-policy.ts";

test("checkout review retains the exact authorized decimal without converting to a float", () => {
  assert.deepEqual(checkoutReview({ amount: "999.80", currency: "NGN", itemLabel: "Invoice INV-1 balance" }), {
    ok: true,
    draft: { amount: "999.80", currency: "NGN", itemLabel: "Invoice INV-1 balance" },
  });
});

test("checkout review fails closed on invalid amount, currency or item label", () => {
  for (const amount of ["0", "0.000", "-1", "1e3", "NaN", "01.00", "1." , "9".repeat(31)]) {
    assert.equal(checkoutReview({ amount, currency: "NGN", itemLabel: "Invoice INV-1" }).ok, false, amount);
  }
  for (const currency of ["ngn", "NG", "USDX", " NGN"]) {
    assert.equal(checkoutReview({ amount: "1.00", currency, itemLabel: "Invoice INV-1" }).ok, false, currency);
  }
  assert.equal(checkoutReview({ amount: "1", currency: "NGN", itemLabel: " " }).ok, false);
  assert.equal(checkoutReview({ amount: "1", currency: "NGN", itemLabel: "x".repeat(181) }).ok, false);
});
