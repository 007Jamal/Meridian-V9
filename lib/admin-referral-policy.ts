const uuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
type Row = Record<string, unknown>;

function validDate(value: unknown) {
  return typeof value === "string" && Number.isFinite(Date.parse(value)) ? value : null;
}

export function adminReferralRecord(value: unknown) {
  if (!value || typeof value !== "object" || Array.isArray(value)) throw new Error("Referral record unavailable");
  const row = value as Row;
  if (typeof row.id !== "string" || !uuid.test(row.id) || typeof row.referrer_id !== "string" || !uuid.test(row.referrer_id)) throw new Error("Referral record unavailable");
  const status = typeof row.status === "string" ? row.status.trim().slice(0, 80) : "Status not recorded";
  return {
    id: row.id,
    referrerId: row.referrer_id,
    status: status || "Status not recorded",
    createdAt: validDate(row.created_at),
    paidAt: validDate(row.paid_at),
  };
}
