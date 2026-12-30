import test from "node:test";
import assert from "node:assert/strict";
import { adminTaxRecord } from "../lib/admin-tax-policy.ts";

const id = "00000000-0000-4000-8000-000000000001";

test("Admin tax projection omits amounts and preserves only a safely represented raw rate", () => {
  const row = adminTaxRecord({ id, tax_name: "VAT", tax_code: "VAT-STD", jurisdiction: "NG", rate: "0.0750", status: "recorded", created_at: "2026-01-01T00:00:00Z", invoice_id: id, payment_id: null, tax_amount: "75.00", taxable_amount: "1000.00", private: "TAX-PRIVATE-SECRET" });
  assert.deepEqual(row, { id, name: "VAT", code: "VAT-STD", jurisdiction: "NG", rate: "0.0750", status: "recorded", createdAt: "2026-01-01T00:00:00Z", invoiceId: id, paymentId: null });
  assert.equal("taxAmount" in row, false);
  assert.equal("taxableAmount" in row, false);
});

test("unsafe rate numbers and malformed relation IDs do not produce invented tax labels", () => {
  assert.equal(adminTaxRecord({ id, rate: 0.075 }).rate, null);
  assert.equal(adminTaxRecord({ id, rate: "0.075" }).rate, "0.075");
  assert.throws(() => adminTaxRecord({ id, invoice_id: "bad" }));
});
