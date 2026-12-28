const uuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

function label(value: unknown, fallback: string, max = 1200) {
  return typeof value === "string" && value.trim() ? value.trim().slice(0, max) : fallback;
}

function date(value: unknown) {
  return typeof value === "string" && Number.isFinite(Date.parse(value)) ? value : null;
}

export function adminRefundRecord(value: unknown) {
  if (!value || typeof value !== "object" || Array.isArray(value)) throw new Error("Refund record unavailable");
  const row = value as Record<string, unknown>;
  if (typeof row.id !== "string" || !uuid.test(row.id) || typeof row.payment_id !== "string" || !uuid.test(row.payment_id)) throw new Error("Refund record unavailable");
  return {
    id: row.id,
    paymentId: row.payment_id,
    amount: row.amount,
    currency: row.currency,
    status: label(row.status, "Status not recorded", 80),
    reason: label(row.reason, "Reason not recorded"),
    createdAt: date(row.created_at),
    approvedAt: date(row.approved_at),
    processedAt: date(row.processed_at),
  };
}
