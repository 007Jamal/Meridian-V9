export type PaymentProvider = "paystack" | "bachs";

export type VerifiedPaymentCharge = {
  provider: PaymentProvider;
  eventType: "charge.success" | "collection.succeeded";
  providerTransactionId: string;
  reference: string;
  amountMinor: number;
  currency: string;
};

export type TrustedPaymentAttempt = {
  id: string;
  provider: PaymentProvider;
  invoiceId: string;
  reference: string;
  amountMinor: number;
  currency: string;
};

export type AtomicSettlementInput = {
  attemptId: string;
  invoiceId: string;
  provider: PaymentProvider;
  providerEventId: string;
  eventType: VerifiedPaymentCharge["eventType"];
  reference: string;
  amountMinor: number;
  currency: string;
};

/**
 * Production adapters must re-read/lock the attempt and invoice, deduplicate the
 * provider event, and persist payment + invoice changes in one database transaction.
 */
export type PaymentSettlementStore = {
  findAttemptByReference(provider: PaymentProvider, reference: string): Promise<TrustedPaymentAttempt | null>;
  applyVerifiedChargeAtomically(input: AtomicSettlementInput): Promise<"applied" | "duplicate" | "conflict" | "rejected" | "unavailable">;
};

export type PaymentSettlementResult =
  | { kind: "invalid_charge" }
  | { kind: "attempt_not_found" }
  | { kind: "attempt_invalid" }
  | { kind: "payment_mismatch"; reason: "expected-payment-invalid" | "reference-mismatch" | "currency-mismatch" | "amount-mismatch" }
  | { kind: "applied" | "duplicate" | "conflict" | "rejected" | "unavailable" };

const uuidPattern = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

function eventMatchesProvider(charge: VerifiedPaymentCharge) {
  return (charge.provider === "paystack" && charge.eventType === "charge.success")
    || (charge.provider === "bachs" && charge.eventType === "collection.succeeded");
}

/**
 * Process normalized charge facts only after the provider adapter verifies its
 * raw-body signature and event. The store still owns atomic event deduplication
 * and invoice/payment persistence.
 */
export async function processVerifiedPaymentSettlement(input: {
  charge: VerifiedPaymentCharge;
  store: PaymentSettlementStore;
}): Promise<PaymentSettlementResult> {
  const charge = input.charge;
  if (!eventMatchesProvider(charge)
    || !/^[A-Za-z0-9][A-Za-z0-9_.:-]{0,127}$/.test(charge.providerTransactionId)
    || !Number.isSafeInteger(charge.amountMinor)
    || charge.amountMinor <= 0
    || !/^[A-Za-z0-9_-]{1,100}$/.test(charge.reference)
    || !/^[A-Z]{3}$/.test(charge.currency)) return { kind: "invalid_charge" };

  let attempt: TrustedPaymentAttempt | null;
  try {
    attempt = await input.store.findAttemptByReference(charge.provider, charge.reference);
  } catch {
    return { kind: "unavailable" };
  }
  if (!attempt) return { kind: "attempt_not_found" };
  if (!uuidPattern.test(attempt.id) || !uuidPattern.test(attempt.invoiceId) || attempt.provider !== charge.provider) return { kind: "attempt_invalid" };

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
      provider: charge.provider,
      providerEventId: charge.providerTransactionId,
      eventType: charge.eventType,
      reference: charge.reference,
      amountMinor: charge.amountMinor,
      currency: charge.currency,
    });
    if (outcome !== "applied" && outcome !== "duplicate" && outcome !== "conflict" && outcome !== "rejected" && outcome !== "unavailable") {
      return { kind: "unavailable" };
    }
    return { kind: outcome };
  } catch {
    return { kind: "unavailable" };
  }
}

export type VerifiedPaystackCharge = {
  event: "charge.success";
  providerTransactionId: number;
  reference: string;
  amountMinor: number;
  currency: string;
};

export type PaystackSettlementStore = PaymentSettlementStore;
export type PaystackSettlementResult = PaymentSettlementResult;

/** Compatibility adapter for the existing Paystack webhook policy output. */
export async function processVerifiedPaystackSettlement(input: {
  charge: VerifiedPaystackCharge;
  store: PaystackSettlementStore;
}): Promise<PaystackSettlementResult> {
  const charge = input.charge;
  if (!Number.isSafeInteger(charge.providerTransactionId) || charge.providerTransactionId <= 0) return { kind: "invalid_charge" };
  return processVerifiedPaymentSettlement({
    charge: {
      provider: "paystack",
      eventType: charge.event,
      providerTransactionId: String(charge.providerTransactionId),
      reference: charge.reference,
      amountMinor: charge.amountMinor,
      currency: charge.currency,
    },
    store: input.store,
  });
}
