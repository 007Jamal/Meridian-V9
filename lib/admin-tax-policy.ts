const uuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const decimal = /^-?(0|[1-9]\d{0,29})(\.\d{1,12})?$/;

function label(value: unknown, fallback: string, max = 120) {
  return typeof value === "string" && value.trim() ? value.trim().slice(0, max) : fallback;
}

function date(value: unknown) {
  return typeof value === "string" && Number.isFinite(Date.parse(value)) ? value : null;
}

function rate(value: unknown) {
  const raw = typeof value === "string" ? value : typeof value === "number" && Number.isSafeInteger(value) ? String(value) : null;
  return raw !== null && decimal.test(raw) ? raw : null;
}

export function adminTaxRecord(value: unknown) {
  if (!value || typeof value !== "object" || Array.isArray(value)) throw new Error("Tax record unavailable");
  const row = value as Record<string, unknown>;
  if (typeof row.id !== "string" || !uuid.test(row.id)) throw new Error("Tax record unavailable");
  const invoiceId = row.invoice_id == null ? null : typeof row.invoice_id === "string" && uuid.test(row.invoice_id) ? row.invoice_id : undefined;
  const paymentId = row.payment_id == null ? null : typeof row.payment_id === "string" && uuid.test(row.payment_id) ? row.payment_id : undefined;
  if (invoiceId === undefined || paymentId === undefined) throw new Error("Tax record unavailable");
  return { id: row.id, name: label(row.tax_name, "Tax name not recorded"), code: label(row.tax_code, "Code not recorded"), jurisdiction: label(row.jurisdiction, "Jurisdiction not recorded"), rate: rate(row.rate), status: label(row.status, "Status not recorded", 80), createdAt: date(row.created_at), invoiceId, paymentId };
}
