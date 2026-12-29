export type VerifiedPaystackCharge = {
  event: "charge.success";
  providerTransactionId: number;
  reference: string;
  amountMinor: number;
  currency: string;
};

export type TrustedPaymentAttempt = {
  id: string;
  invoiceId: string;
  reference: string;
  amountMinor: number;
  currency: string;
};

export type AtomicSettlementInput = {
  attemptId: string;
  invoiceId: string;
  provider: "paystack";
  providerEventId: string;
  eventType: "charge.success";
  reference: string;
  amountMinor: number;
  currency: string;
};

/**
 * Production adapters must re-read/lock the attempt and invoice, deduplicate the
 * provider event, and persist payment + invoice changes in one database transaction.
 */
export type PaystackSettlementStore = {
  findAttemptByReference(provider: "paystack", reference: string): Promise<TrustedPaymentAttempt | null>;
  applyVerifiedChargeAtomically(input: AtomicSettlementInput): Promise<"applied" | "duplicate" | "conflict" | "rejected" | "unavailable">;
};

export type PaystackSettlementResult =
  | { kind: "invalid_charge" }
  | { kind: "attempt_not_found" }
  | { kind: "attempt_invalid" }
  | { kind: "payment_mismatch"; reason: "expected-payment-invalid" | "reference-mismatch" | "currency-mismatch" | "amount-mismatch" }
  | { kind: "applied" | "duplicate" | "conflict" | "rejected" | "unavailable" };

const uuidPattern = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

/** Process charge facts only after the webhook HMAC policy has verified the raw body. */
export async function processVerifiedPaystackSettlement(input: {
  charge: VerifiedPaystackCharge;
  store: PaystackSettlementStore;
}): Promise<PaystackSettlementResult> {
  const charge = input.charge;
  if (charge.event !== "charge.success"
    || !Number.isSafeInteger(charge.providerTransactionId)
    || charge.providerTransactionId <= 0
    || !Number.isSafeInteger(charge.amountMinor)
    || charge.amountMinor <= 0
    || !/^[A-Za-z0-9_-]{1,100}$/.test(charge.reference)
    || !/^[A-Z]{3}$/.test(charge.currency)) return { kind: "invalid_charge" };

  let attempt: TrustedPaymentAttempt | null;
  try {
    attempt = await input.store.findAttemptByReference("paystack", charge.reference);
  } catch {
    return { kind: "unavailable" };
  }
  if (!attempt) return { kind: "attempt_not_found" };
  if (!uuidPattern.test(attempt.id) || !uuidPattern.test(attempt.invoiceId)) return { kind: "attempt_invalid" };

  if (!/^[A-Za-z0-9_-]{1,100}$/.test(attempt.reference)
    || !Number.isSafeInteger(attempt.amountMinor)
    || attempt.amountMinor <= 0
    || !/^[A-Z]{3}$/.test(attempt.currency)) return { kind: "payment_mismatch", reason: "expected-payment-invalid" };
  if (charge.reference !== attempt.reference) return { kind: "payment_mismatch", reason: "reference-mismatch" };
  if (charge.currency !== attempt.currency) return { kind: "payment_mismatch", reason: "currency-mismatch" };
  if (charge.amountMinor !== attempt.amountMinor) return { kind: "payment_mismatch", reason: "amount-mismatch" };

  try {
    const outcome: unknown = await input.store.applyVerifiedChargeAtomically({
      attemptId: attempt.id,
      invoiceId: attempt.invoiceId,
      provider: "paystack",
      providerEventId: String(charge.providerTransactionId),
      eventType: charge.event,
      reference: charge.reference,
      amountMinor: charge.amountMinor,
      currency: charge.currency,
    });
    if (outcome !== "applied" && outcome !== "duplicate" && outcome !== "conflict" && outcome !== "rejected" && outcome !== "unavailable") {
      return { kind: "unavailable" };
    }
    return {
      kind: outcome,
    };
  } catch {
    return { kind: "unavailable" };
  }
}
