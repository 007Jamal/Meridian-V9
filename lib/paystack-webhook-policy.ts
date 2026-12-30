import { createHmac, timingSafeEqual } from "node:crypto";

export type VerifiedPaystackCharge = {
  event: "charge.success";
  providerTransactionId: number;
  reference: string;
  amountMinor: number;
  currency: string;
};

export type PaystackDeliveryClassification = "new" | "duplicate" | "conflict";

export type ExpectedPaystackPayment = {
  reference: string;
  amountMinor: number;
  currency: string;
};

export type PaystackPaymentMatch =
  | { ok: true }
  | { ok: false; reason: "expected-payment-invalid" | "reference-mismatch" | "currency-mismatch" | "amount-mismatch" };

export type PaystackWebhookBodyResult =
  | { ok: true; rawBody: string }
  | { ok: false; reason: "too-large" | "invalid-utf8" | "unreadable" };

type VerificationResult =
  | { ok: true; charge: VerifiedPaystackCharge }
  | { ok: false; reason: "configuration" | "signature" | "payload" };

const referencePattern = /^[A-Za-z0-9_-]{1,100}$/;
export const MAX_PAYSTACK_WEBHOOK_BYTES = 64 * 1024;

/** Read at most the allowed byte count before decoding, so a future route can reject oversized streams before buffering them fully. */
export async function readPaystackWebhookBody(request: Pick<Request, "body">): Promise<PaystackWebhookBodyResult> {
  if (!request.body) return { ok: true, rawBody: "" };

  const reader = request.body.getReader();
  const chunks: Uint8Array[] = [];
  let totalBytes = 0;
  try {
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      totalBytes += value.byteLength;
      if (totalBytes > MAX_PAYSTACK_WEBHOOK_BYTES) {
        await reader.cancel().catch(() => undefined);
        return { ok: false, reason: "too-large" };
      }
      chunks.push(value);
    }
  } catch {
    return { ok: false, reason: "unreadable" };
  } finally {
    reader.releaseLock();
  }

  const bytes = new Uint8Array(totalBytes);
  let offset = 0;
  for (const chunk of chunks) {
    bytes.set(chunk, offset);
    offset += chunk.byteLength;
  }
  try {
    return { ok: true, rawBody: new TextDecoder("utf-8", { fatal: true, ignoreBOM: true }).decode(bytes) };
  } catch {
    return { ok: false, reason: "invalid-utf8" };
  }
}

/** Verify Paystack's signature over the exact raw body before interpreting event fields. */
export function verifyPaystackChargeWebhook(
  rawBody: string,
  signature: string | null,
  secret: string | null,
): VerificationResult {
  if (typeof rawBody !== "string" || !secret?.trim()) return { ok: false, reason: "configuration" };
  if (Buffer.byteLength(rawBody, "utf8") > MAX_PAYSTACK_WEBHOOK_BYTES) return { ok: false, reason: "payload" };
  if (typeof signature !== "string" || !/^[a-f0-9]{128}$/i.test(signature)) return { ok: false, reason: "signature" };

  const expected = createHmac("sha512", secret).update(rawBody, "utf8").digest();
  const supplied = Buffer.from(signature, "hex");
  if (supplied.length !== expected.length || !timingSafeEqual(supplied, expected)) return { ok: false, reason: "signature" };

  let parsed: unknown;
  try { parsed = JSON.parse(rawBody); } catch { return { ok: false, reason: "payload" }; }
  if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) return { ok: false, reason: "payload" };
  const envelope = parsed as Record<string, unknown>;
  if (envelope.event !== "charge.success" || !envelope.data || typeof envelope.data !== "object" || Array.isArray(envelope.data)) return { ok: false, reason: "payload" };
  const data = envelope.data as Record<string, unknown>;
  if (data.status !== "success" || !Number.isSafeInteger(data.id) || (data.id as number) <= 0 || !Number.isSafeInteger(data.amount) || (data.amount as number) <= 0) return { ok: false, reason: "payload" };
  if (typeof data.currency !== "string" || !/^[A-Z]{3}$/.test(data.currency)) return { ok: false, reason: "payload" };
  if (typeof data.reference !== "string" || !referencePattern.test(data.reference)) return { ok: false, reason: "payload" };

  return {
    ok: true,
    charge: {
      event: "charge.success",
      providerTransactionId: data.id as number,
      reference: data.reference,
      amountMinor: data.amount as number,
      currency: data.currency,
    },
  };
}

/** Compare against a verified event snapshot; durable atomic idempotency still requires storage. */
export function classifyPaystackDelivery(
  prior: readonly VerifiedPaystackCharge[],
  incoming: VerifiedPaystackCharge,
): PaystackDeliveryClassification {
  const sameTransaction = prior.find((charge) => charge.providerTransactionId === incoming.providerTransactionId);
  if (sameTransaction) {
    return sameTransaction.reference === incoming.reference
      && sameTransaction.amountMinor === incoming.amountMinor
      && sameTransaction.currency === incoming.currency
      ? "duplicate"
      : "conflict";
  }
  if (prior.some((charge) => charge.reference === incoming.reference)) return "conflict";
  return "new";
}

/** Compare signed provider facts with a server-prepared payment attempt, without settling it. */
export function matchPaystackChargeToExpectedPayment(
  charge: VerifiedPaystackCharge,
  expected: ExpectedPaystackPayment,
): PaystackPaymentMatch {
  if (!referencePattern.test(expected.reference)
    || !Number.isSafeInteger(expected.amountMinor)
    || expected.amountMinor <= 0
    || !/^[A-Z]{3}$/.test(expected.currency)) {
    return { ok: false, reason: "expected-payment-invalid" };
  }
  if (charge.reference !== expected.reference) return { ok: false, reason: "reference-mismatch" };
  if (charge.currency !== expected.currency) return { ok: false, reason: "currency-mismatch" };
  if (charge.amountMinor !== expected.amountMinor) return { ok: false, reason: "amount-mismatch" };
  return { ok: true };
}
