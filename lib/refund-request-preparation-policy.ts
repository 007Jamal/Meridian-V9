const amountPattern = /^(0|[1-9]\d{0,29})(\.\d{1,12})?$/;

export type RefundRequestDraft = { amount: string; reason: string };

function decimalUnits(value: string, scale: number) {
  const [whole, fraction = ""] = value.split(".");
  return BigInt(whole) * BigInt(10) ** BigInt(scale) + BigInt((fraction + "0".repeat(scale)).slice(0, scale) || "0");
}

export function reviewRefundRequestDraft(input: unknown, paymentAmount: string) {
  if (!input || typeof input !== "object" || Array.isArray(input) || !amountPattern.test(paymentAmount)) {
    return { ok: false as const, error: "Refund details are unavailable. Reopen the payment record before preparing a request." };
  }
  const source = input as Record<string, unknown>;
  if (typeof source.amount !== "string" || !amountPattern.test(source.amount.trim())) {
    return { ok: false as const, error: "Enter a positive amount using digits and an optional decimal point." };
  }
  const amount = source.amount.trim();
  if (!/[1-9]/.test(amount.replace(".", ""))) {
    return { ok: false as const, error: "The requested amount must be greater than zero." };
  }
  const scale = Math.max(amount.split(".")[1]?.length ?? 0, paymentAmount.split(".")[1]?.length ?? 0);
  if (decimalUnits(amount, scale) > decimalUnits(paymentAmount, scale)) {
    return { ok: false as const, error: "The requested amount cannot exceed this recorded payment." };
  }
  if (typeof source.reason !== "string" || source.reason.trim().length < 20 || source.reason.length > 1000) {
    return { ok: false as const, error: "Explain the request in 20–1000 characters." };
  }
  return { ok: true as const, draft: { amount, reason: source.reason.trim() } };
}
