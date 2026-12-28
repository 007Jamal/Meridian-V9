const uuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
type Row = Record<string, unknown>;

function recordedDate(value: unknown, required = false) {
  if (value == null && !required) return null;
  if (typeof value !== "string" || !value.includes("T") || !Number.isFinite(Date.parse(value))) throw new Error("Referral record unavailable");
  return value;
}

export function adminReferralRecord(value: unknown) {
  if (!value || typeof value !== "object" || Array.isArray(value)) throw new Error("Referral record unavailable");
  const row = value as Row;
  if (typeof row.id !== "string" || !uuid.test(row.id) || typeof row.referrer_id !== "string" || !uuid.test(row.referrer_id)) throw new Error("Referral record unavailable");
  if (typeof row.status !== "string" || row.status.trim().length > 80) throw new Error("Referral record unavailable");
  const status = row.status.trim() || "Status not recorded";
  return {
    id: row.id,
    referrerId: row.referrer_id,
    status: status || "Status not recorded",
    createdAt: recordedDate(row.created_at, true),
    paidAt: recordedDate(row.paid_at),
  };
}
