const uuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

function optionalTimestamp(value: unknown) {
  if (value === null) return null;
  if (typeof value !== "string" || !/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(?:\.\d{1,6})?(?:Z|[+-]\d{2}:\d{2})$/.test(value) || !Number.isFinite(Date.parse(value))) {
    throw new Error("Reconciliation record unavailable");
  }
  return value;
}

export function adminReconciliationRecord(value: unknown) {
  if (!value || typeof value !== "object" || Array.isArray(value)) throw new Error("Reconciliation record unavailable");
  const row = value as Record<string, unknown>;
  if (typeof row.id !== "string" || !uuid.test(row.id)) throw new Error("Reconciliation record unavailable");
  const paymentId = row.payment_id == null ? null : typeof row.payment_id === "string" && uuid.test(row.payment_id) ? row.payment_id : undefined;
  if (paymentId === undefined) throw new Error("Reconciliation record unavailable");
  const createdAt = optionalTimestamp(row.created_at);
  const resolvedAt = optionalTimestamp(row.resolved_at);
  const status = typeof row.reconciliation_status === "string" ? row.reconciliation_status.trim().slice(0, 80) : "Status not recorded";
  return {
    id: row.id,
    paymentId,
    status: status || "Status not recorded",
    createdAt,
    resolvedAt,
  };
}
