export const invoiceId = "00000000-0000-4000-8000-000000000850";
export const invoiceHeader = {
  id: invoiceId, invoice_number: "OFFLINE-INV-850", description: "Website invoice", amount: "1000.10", total_amount: "1000.10",
  currency: "NGN", status: "issued", issued_at: "2026-01-01T00:00:00Z", paid_at: null, due_date: "2026-02-01",
};
export function invoiceDetail() { return {
  invoice: { ...invoiceHeader, subtotal: "1000.10", discount_amount: "0.00", tax_amount: "0.00", notes: "Client invoice note", payment_mode: "full", billing_name: "Client Demo", billing_email: "client@example.invalid", billing_address: null, document_id: null },
  items: [{ id: "00000000-0000-4000-8000-000000000860", description: "Website design", quantity: "1", unit_price: "1000.10", tax_amount: "0.00", line_total: "1000.10" }],
  payments: [{ id: "00000000-0000-4000-8000-000000000870", amount: "0.30", currency: "NGN", status: "successful", paid_at: "2026-01-02T00:00:00Z" }],
  receipts: [], milestones: [], project: null, paid_total: "0.30", balance_due: "999.80",
}; }
