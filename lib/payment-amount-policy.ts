const majorAmountPattern = /^(0|[1-9]\d{0,29})(?:\.(\d{1,12}))?$/;
const currencyPattern = /^[A-Z]{3}$/;
const maxSafeMinorUnits = BigInt(Number.MAX_SAFE_INTEGER);

export type PaymentAmountResult =
  | { ok: true; amountMinor: number; currency: string }
  | { ok: false; reason: "invalid-currency" | "invalid-scale" | "invalid-amount" | "unsupported-precision" | "unsafe-amount" | "zero-amount" };

/**
 * Convert an exact invoice decimal string to the provider's integer minor units.
 * `fractionDigits` must come from the configured currency rules; no JS float is used.
 */
export function paymentAmountMinorUnits(amount: unknown, currency: unknown, fractionDigits: number): PaymentAmountResult {
  if (typeof currency !== "string" || !currencyPattern.test(currency)) return { ok: false, reason: "invalid-currency" };
  if (!Number.isInteger(fractionDigits) || fractionDigits < 0 || fractionDigits > 6) return { ok: false, reason: "invalid-scale" };
  if (typeof amount !== "string") return { ok: false, reason: "invalid-amount" };

  const normalizedAmount = amount.trim();
  const match = majorAmountPattern.exec(normalizedAmount);
  if (!match) return { ok: false, reason: "invalid-amount" };

  const whole = match[1];
  const fraction = match[2] ?? "";
  const keptFraction = fraction.slice(0, fractionDigits);
  const excessFraction = fraction.slice(fractionDigits);
  if (/[1-9]/.test(excessFraction)) return { ok: false, reason: "unsupported-precision" };

  const factor = BigInt(10) ** BigInt(fractionDigits);
  const units = BigInt(whole) * factor + BigInt(keptFraction.padEnd(fractionDigits, "0") || "0");
  if (units === BigInt(0)) return { ok: false, reason: "zero-amount" };
  if (units > maxSafeMinorUnits) return { ok: false, reason: "unsafe-amount" };

  return { ok: true, amountMinor: Number(units), currency };
}
