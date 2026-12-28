import test from "node:test";
import assert from "node:assert/strict";
import { financeAmountLabel, financeDateLabel } from "../lib/admin-finance-overview-policy.ts";

test("finance labels preserve exact decimal digits and never coerce fractional values through Number", () => {
  assert.equal(financeAmountLabel("9007199254740993.01", "NGN"), "NGN 9,007,199,254,740,993.01");
  assert.equal(financeAmountLabel("-1200.5000", "USD"), "USD -1,200.5000");
  assert.equal(financeAmountLabel(500, "NGN"), "NGN 500");
  assert.equal(financeAmountLabel(0.1, "NGN"), "Exact amount unavailable");
  assert.equal(financeAmountLabel("1.1234567890123", "NGN"), "Exact amount unavailable");
  assert.equal(financeAmountLabel("12.00", "₦"), "Exact amount unavailable");
});

test("finance date labels turn missing or malformed timestamps into an explicit state", () => {
  assert.equal(financeDateLabel(null), "Date not recorded");
  assert.equal(financeDateLabel("not a date"), "Date not recorded");
  assert.notEqual(financeDateLabel("2026-01-01T00:00:00.000Z"), "Date not recorded");
});
