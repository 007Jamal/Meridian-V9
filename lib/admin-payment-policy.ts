const uuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

function label(value: unknown, fallback: string) {
  return typeof value === "string" && value.trim() ? value.trim().slice(0, 80) : fallback;
}

function date(value: unknown) {
  return typeof value === "string" && Number.isFinite(Date.parse(value)) ? value : null;
}

export function adminPaymentRecord(value: unknown) {
  if (!value || typeof value !== "object" || Array.isArray(value)) throw new Error("Payment record unavailable");
  const row = value as Record<string, unknown>;
  if (typeof row.id !== "string" || !uuid.test(row.id)) throw new Error("Payment record unavailable");
  const invoiceId = row.invoice_id == null ? null : typeof row.invoice_id === "string" && uuid.test(row.invoice_id) ? row.invoice_id : undefined;
  const milestoneId = row.milestone_id == null ? null : typeof row.milestone_id === "string" && uuid.test(row.milestone_id) ? row.milestone_id : undefined;
  if (invoiceId === undefined || milestoneId === undefined) throw new Error("Payment record unavailable");
  return {
    id: row.id,
    invoiceId,
    milestoneId,
    amount: row.amount,
    currency: row.currency,
    provider: label(row.provider, "Provider not recorded"),
    status: label(row.status, "Status not recorded"),
    createdAt: date(row.created_at),
    paidAt: date(row.paid_at),
  };
}
