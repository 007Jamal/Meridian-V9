const amountPattern = /^(0|[1-9]\d{0,29})(\.\d{1,12})?$/;

function isPositiveAmount(value: string) {
  if (!amountPattern.test(value)) return false;
  const [whole, fraction = ""] = value.split(".");
  return BigInt(whole) > BigInt(0) || /[1-9]/.test(fraction);
}

export function checkoutReview(input: unknown) {
  if (!input || typeof input !== "object" || Array.isArray(input)) return { ok: false as const };
  const record = input as Record<string, unknown>;
  if (typeof record.amount !== "string" || !isPositiveAmount(record.amount) || typeof record.currency !== "string" || !/^[A-Z]{3}$/.test(record.currency) || typeof record.itemLabel !== "string" || !record.itemLabel.trim() || record.itemLabel.length > 180) return { ok: false as const };
  return { ok: true as const, draft: { amount: record.amount, currency: record.currency, itemLabel: record.itemLabel.trim() } };
}
