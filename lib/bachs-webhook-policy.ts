import { createHmac, timingSafeEqual } from "node:crypto";

export const MAX_BACHS_WEBHOOK_BYTES = 64 * 1024;
export const BACHS_WEBHOOK_TIMESTAMP_TOLERANCE_SECONDS = 300;

export type BachsWebhookBodyResult =
  | { ok: true; rawBody: string }
  | { ok: false; reason: "too-large" | "invalid-utf8" | "unreadable" };

export type BachsSignatureHeaders = {
  timestamp: string | null;
  signature: string | null;
  signatureV2: string | null;
};

export type BachsSignatureResult =
  | { ok: true; timestamp: number; version: "v1" | "v2" }
  | { ok: false; reason: "configuration" | "signature" | "timestamp" | "payload" };

export type VerifiedBachsCollection = {
  provider: "bachs";
  eventType: "collection.succeeded";
  /** Bachs event ID is the durable delivery identity, including null charge_id cases. */
  providerTransactionId: string;
  chargeId: string | null;
  reference: string;
  amountMinor: number;
  currency: string;
  organizationId: string;
  createdAt: string;
};

export type BachsCollectionResult =
  | { ok: true; charge: VerifiedBachsCollection; signatureVersion: "v1" | "v2" }
  | { ok: false; reason: "configuration" | "signature" | "timestamp" | "payload" | "event" | "organization" | "payment-status" | "amount" };

/** Read a bounded body and preserve its exact UTF-8 representation for signature checks. */
export async function readBachsWebhookBody(request: Pick<Request, "body">): Promise<BachsWebhookBodyResult> {
  if (!request.body) return { ok: true, rawBody: "" };
  const reader = request.body.getReader();
  const chunks: Uint8Array[] = [];
  let totalBytes = 0;
  try {
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      totalBytes += value.byteLength;
      if (totalBytes > MAX_BACHS_WEBHOOK_BYTES) {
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

function validHexDigest(value: string): boolean {
  return /^[a-f0-9]{64}$/i.test(value);
}

function digestMatches(expected: Buffer, candidate: string): boolean {
  if (!validHexDigest(candidate)) return false;
  const supplied = Buffer.from(candidate, "hex");
  return supplied.length === expected.length && timingSafeEqual(supplied, expected);
}

function exactAmountMinorUnits(amount: unknown, currency: string, fractionDigits: number | undefined): number | null {
  if (!Number.isInteger(fractionDigits) || (fractionDigits as number) < 0 || (fractionDigits as number) > 6
    || typeof amount !== "string" || !/^(0|[1-9]\d{0,29})(?:\.(\d{1,12}))?$/.test(amount)) return null;
  const match = /^(0|[1-9]\d{0,29})(?:\.(\d{1,12}))?$/.exec(amount);
  if (!match) return null;
  const scale = fractionDigits as number;
  const whole = match[1];
  const fraction = match[2] ?? "";
  const excessFraction = fraction.slice(scale);
  if (/[1-9]/.test(excessFraction)) return null;
  const factor = BigInt(10) ** BigInt(scale);
  const units = BigInt(whole) * factor + BigInt(fraction.slice(0, scale).padEnd(scale, "0") || "0");
  if (units <= BigInt(0) || units > BigInt(Number.MAX_SAFE_INTEGER)) return null;
  return Number(units);
}

/**
 * Verify Bachs' documented V2 (preferred) or legacy V1 signature against the
 * exact body. This verifies authenticity/freshness only; it does not parse,
 * persist, deduplicate, match, or settle a payment event.
 */
export function verifyBachsWebhookSignature(
  rawBody: string,
  headers: BachsSignatureHeaders,
  secret: string | null,
  nowSeconds = Math.floor(Date.now() / 1000),
): BachsSignatureResult {
  if (!secret?.trim()) return { ok: false, reason: "configuration" };
  if (typeof rawBody !== "string" || Buffer.byteLength(rawBody, "utf8") > MAX_BACHS_WEBHOOK_BYTES) {
    return { ok: false, reason: "payload" };
  }
  if (!Number.isSafeInteger(nowSeconds) || nowSeconds < 0) return { ok: false, reason: "timestamp" };

  let timestampText: string | null = null;
  let signatures: string[] = [];
  let version: "v1" | "v2";
  if (headers.signatureV2 !== null) {
    version = "v2";
    const parts = headers.signatureV2.split(",");
    let timestamps: string[] = [];
    for (const rawPart of parts) {
      const part = rawPart.trim();
      const separator = part.indexOf("=");
      if (separator < 1) return { ok: false, reason: "signature" };
      const key = part.slice(0, separator);
      const value = part.slice(separator + 1);
      if (!value) return { ok: false, reason: "signature" };
      if (key === "t") timestamps.push(value);
      else if (key === "v1") signatures.push(value);
      else return { ok: false, reason: "signature" };
    }
    if (timestamps.length !== 1 || signatures.length === 0) return { ok: false, reason: "signature" };
    timestampText = timestamps[0];
  } else {
    version = "v1";
    timestampText = headers.timestamp;
    if (headers.signature !== null) signatures = [headers.signature];
  }

  if (timestampText === null || !/^(0|[1-9][0-9]{0,11})$/.test(timestampText)) return { ok: false, reason: "timestamp" };
  const timestamp = Number(timestampText);
  if (!Number.isSafeInteger(timestamp) || Math.abs(nowSeconds - timestamp) > BACHS_WEBHOOK_TIMESTAMP_TOLERANCE_SECONDS) {
    return { ok: false, reason: "timestamp" };
  }
  if (signatures.length === 0 || signatures.some((signature) => !validHexDigest(signature))) {
    return { ok: false, reason: "signature" };
  }

  const expected = createHmac("sha256", secret).update(`${timestamp}.`, "utf8").update(rawBody, "utf8").digest();
  if (!signatures.some((signature) => digestMatches(expected, signature))) return { ok: false, reason: "signature" };
  return { ok: true, timestamp, version };
}

/** Verify and normalize only an exact, account-scoped successful collection. */
export function verifyBachsCollectionWebhook(
  rawBody: string,
  headers: BachsSignatureHeaders,
  secret: string | null,
  expectedOrganizationId: string,
  currencyFractionDigits: Readonly<Record<string, number>>,
  nowSeconds = Math.floor(Date.now() / 1000),
): BachsCollectionResult {
  const signature = verifyBachsWebhookSignature(rawBody, headers, secret, nowSeconds);
  if (!signature.ok) return signature;

  let parsed: unknown;
  try { parsed = JSON.parse(rawBody); } catch { return { ok: false, reason: "event" }; }
  if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) return { ok: false, reason: "event" };
  const envelope = parsed as Record<string, unknown>;
  if (typeof envelope.id !== "string" || !/^evt_[A-Za-z0-9_-]{1,120}$/.test(envelope.id)
    || envelope.type !== "collection.succeeded"
    || typeof envelope.created_at !== "string"
    || !/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(?:\.\d{1,3})?Z$/.test(envelope.created_at)
    || !Number.isFinite(Date.parse(envelope.created_at))
    || typeof envelope.organization_id !== "string"
    || envelope.organization_id.length < 1 || envelope.organization_id.length > 128
    || !envelope.data || typeof envelope.data !== "object" || Array.isArray(envelope.data)) {
    return { ok: false, reason: "event" };
  }
  if (!expectedOrganizationId || envelope.organization_id !== expectedOrganizationId) return { ok: false, reason: "organization" };

  const data = envelope.data as Record<string, unknown>;
  if (data.status !== "SUCCEEDED") return { ok: false, reason: "payment-status" };
  if (typeof data.reference !== "string" || !/^[A-Za-z0-9_-]{1,100}$/.test(data.reference)
    || typeof data.currency !== "string" || !/^[A-Z]{3}$/.test(data.currency)
    || (data.charge_id !== null && (typeof data.charge_id !== "string" || !/^ch_[A-Za-z0-9_-]{1,120}$/.test(data.charge_id)))) {
    return { ok: false, reason: "event" };
  }
  const fractionDigits = Object.prototype.hasOwnProperty.call(currencyFractionDigits, data.currency)
    ? currencyFractionDigits[data.currency]
    : undefined;
  const amountMinor = exactAmountMinorUnits(data.amount, data.currency, fractionDigits);
  if (amountMinor === null) return { ok: false, reason: "amount" };

  return {
    ok: true,
    signatureVersion: signature.version,
    charge: {
      provider: "bachs",
      eventType: "collection.succeeded",
      providerTransactionId: envelope.id,
      chargeId: data.charge_id as string | null,
      reference: data.reference,
      amountMinor,
      currency: data.currency,
      organizationId: envelope.organization_id,
      createdAt: envelope.created_at,
    },
  };
}
