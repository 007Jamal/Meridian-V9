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
