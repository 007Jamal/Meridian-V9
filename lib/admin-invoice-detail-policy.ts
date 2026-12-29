const uuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const decimal = /^(0|[1-9]\d{0,29})(\.\d{1,12})?$/;

function object(value: unknown) {
  if (!value || typeof value !== "object" || Array.isArray(value)) throw new Error("Invoice item unavailable");
  return value as Record<string, unknown>;
}

function exactDecimal(value: unknown) {
  if (typeof value === "string" && decimal.test(value)) return value;
  if (typeof value === "number" && Number.isSafeInteger(value) && value >= 0) return String(value);
  throw new Error("Invoice item amount unavailable");
}

export function adminInvoiceItemRecord(value: unknown, expectedInvoiceId: string) {
  if (!uuid.test(expectedInvoiceId)) throw new Error("Invoice item unavailable");
  const row = object(value);
  if (typeof row.id !== "string" || !uuid.test(row.id) || row.invoice_id !== expectedInvoiceId) throw new Error("Invoice item unavailable");
  if (typeof row.description !== "string" || !row.description.trim() || row.description.length > 1000) throw new Error("Invoice item unavailable");
  return {
    id: row.id,
    description: row.description.trim(),
    quantity: exactDecimal(row.quantity),
    unitPrice: exactDecimal(row.unit_price),
    taxAmount: exactDecimal(row.tax_amount),
    lineTotal: exactDecimal(row.line_total),
  };
}
