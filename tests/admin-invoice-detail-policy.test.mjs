import test from "node:test";
import assert from "node:assert/strict";
import { adminInvoiceItemRecord } from "../lib/admin-invoice-detail-policy.ts";

const invoiceId = "00000000-0000-4000-8000-000000000802";
const item = { id: "00000000-0000-4000-8000-000000000803", invoice_id: invoiceId, description: "Discovery and planning", quantity: "1.500", unit_price: "2000.00", tax_amount: "0.00", line_total: "3000.00", created_by: "PRIVATE-ACTOR" };

test("Admin invoice item projection preserves exact decimal text and excludes extra fields", () => {
  assert.deepEqual(adminInvoiceItemRecord(item, invoiceId), {
    id: item.id,
    description: "Discovery and planning",
    quantity: "1.500",
    unitPrice: "2000.00",
    taxAmount: "0.00",
    lineTotal: "3000.00",
  });
});

test("Admin invoice item projection fails closed on foreign, malformed or unsafe values", () => {
  assert.throws(() => adminInvoiceItemRecord({ ...item, invoice_id: "00000000-0000-4000-8000-000000000804" }, invoiceId));
  assert.throws(() => adminInvoiceItemRecord({ ...item, line_total: "1e3" }, invoiceId));
  assert.throws(() => adminInvoiceItemRecord({ ...item, quantity: Number.MAX_SAFE_INTEGER + 1 }, invoiceId));
  assert.throws(() => adminInvoiceItemRecord({ ...item, description: "x".repeat(1001) }, invoiceId));
});
