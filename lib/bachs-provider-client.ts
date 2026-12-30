import "server-only";

const BachsOrigins = {
  sandbox: "https://sandbox-api.bachs.io",
  live: "https://api.bachs.io",
} as const;
const REQUEST_TIMEOUT_MS = 10_000;
const MAX_RESPONSE_BYTES = 16 * 1024;

export type BachsRequestResult<T> =
  | { ok: true; data: T }
  | { ok: false; reason: "configuration" | "input" | "network" | "provider" | "response" | "uncertain" };

export type BachsCheckoutSession = {
  checkoutId: string;
  checkoutUrl: string;
  reference: string;
  status: "open";
};

type FetchLike = typeof fetch;

function validApiKey(value: unknown, mode: "sandbox" | "live"): value is string {
  const prefix = mode === "sandbox" ? "sk_sandbox_" : "sk_live_";
  return typeof value === "string" && value.startsWith(prefix) && value.length >= prefix.length + 16 && !/\s/.test(value);
}

function validReference(value: unknown): value is string {
  return typeof value === "string" && /^[A-Za-z0-9_-]{1,100}$/.test(value);
}

function validIdempotencyKey(value: unknown): value is string {
  return typeof value === "string" && /^[A-Za-z0-9_.:-]{1,128}$/.test(value);
}

function validEmail(value: unknown): value is string {
  return typeof value === "string" && value.length <= 254 && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value);
}

function validSameOriginHttpsUrl(value: unknown, expectedOrigin: unknown): value is string {
  if (typeof value !== "string" || typeof expectedOrigin !== "string") return false;
  try {
    const url = new URL(value);
    const origin = new URL(expectedOrigin);
    return url.protocol === "https:" && origin.protocol === "https:"
      && origin.pathname === "/" && !origin.search && !origin.hash && !origin.username && !origin.password
      && url.origin === origin.origin && !url.username && !url.password && !url.hash;
  } catch { return false; }
}

function validExactAmount(amount: unknown, currency: unknown, fractionDigits: number): amount is string {
  if (typeof currency !== "string" || !/^[A-Z]{3}$/.test(currency)
    || !Number.isInteger(fractionDigits) || fractionDigits < 0 || fractionDigits > 6
    || typeof amount !== "string") return false;
  const match = /^(0|[1-9]\d{0,29})(?:\.(\d{1,12}))?$/.exec(amount);
  if (!match) return false;
  const fraction = match[2] ?? "";
  if (/[1-9]/.test(fraction.slice(fractionDigits))) return false;
  const factor = BigInt(10) ** BigInt(fractionDigits);
  const units = BigInt(match[1]) * factor + BigInt(fraction.slice(0, fractionDigits).padEnd(fractionDigits, "0") || "0");
  return units > BigInt(0) && units <= BigInt(Number.MAX_SAFE_INTEGER);
}

async function readResponseJson(response: Response): Promise<unknown | null> {
  if (!response.body) return null;
  const reader = response.body.getReader();
  const chunks: Uint8Array[] = [];
  let size = 0;
  try {
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      size += value.byteLength;
      if (size > MAX_RESPONSE_BYTES) {
        await reader.cancel().catch(() => undefined);
        return null;
      }
      chunks.push(value);
    }
    const bytes = new Uint8Array(size);
    let offset = 0;
    for (const chunk of chunks) { bytes.set(chunk, offset); offset += chunk.byteLength; }
    return JSON.parse(new TextDecoder("utf-8", { fatal: true }).decode(bytes)) as unknown;
  } catch { return null; } finally { reader.releaseLock(); }
}

/** Create one raw-amount hosted checkout. Caller must persist the payment attempt and idempotency key first. */
export async function createBachsCheckoutSession(input: {
  mode: "sandbox" | "live";
  apiKey: unknown;
  amount: unknown;
  currency: unknown;
  fractionDigits: number;
  reference: unknown;
  idempotencyKey: unknown;
  customerEmail: unknown;
  successUrl: unknown;
  cancelUrl: unknown;
  expectedOrigin: unknown;
  fetchImpl?: FetchLike;
}): Promise<BachsRequestResult<BachsCheckoutSession>> {
  if (input.mode !== "sandbox" && input.mode !== "live") return { ok: false, reason: "configuration" };
  if (!validApiKey(input.apiKey, input.mode)) return { ok: false, reason: "configuration" };
  if (!validExactAmount(input.amount, input.currency, input.fractionDigits)
    || !validReference(input.reference) || !validIdempotencyKey(input.idempotencyKey)
    || !validEmail(input.customerEmail)
    || !validSameOriginHttpsUrl(input.successUrl, input.expectedOrigin)
    || !validSameOriginHttpsUrl(input.cancelUrl, input.expectedOrigin)) return { ok: false, reason: "input" };

  let response: Response;
  try {
    response = await (input.fetchImpl ?? fetch)(new URL("/v1/checkout-sessions", BachsOrigins[input.mode]), {
      method: "POST",
      redirect: "error",
      cache: "no-store",
      signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
      headers: {
        Accept: "application/json",
        Authorization: `Bearer ${input.apiKey}`,
        "Content-Type": "application/json",
        "Idempotency-Key": input.idempotencyKey,
      },
      body: JSON.stringify({
        pricing: { currency: input.currency, amount: input.amount },
        reference: input.reference,
        customer: { email: input.customerEmail },
        success_url: input.successUrl,
        cancel_url: input.cancelUrl,
      }),
    });
  } catch {
    return { ok: false, reason: "uncertain" };
  }

  const payload = await readResponseJson(response);
  if (response.status >= 500) return { ok: false, reason: "uncertain" };
  if (response.status !== 201) return { ok: false, reason: "provider" };
  if (!payload || typeof payload !== "object" || Array.isArray(payload)) return { ok: false, reason: "response" };
  const record = payload as Record<string, unknown>;
  if (record.status !== "open" || record.reference !== input.reference
    || typeof record.checkout_id !== "string" || !/^chk_[A-Za-z0-9_-]{1,120}$/.test(record.checkout_id)
    || typeof record.checkout_url !== "string") return { ok: false, reason: "response" };
  try {
    const checkout = new URL(record.checkout_url);
    if (checkout.protocol !== "https:" || checkout.hostname !== "checkout.bachs.io" || checkout.port
      || checkout.username || checkout.password || checkout.search || checkout.hash
      || !/^\/c\/[A-Za-z0-9_-]{8,128}$/.test(checkout.pathname)) return { ok: false, reason: "response" };
    return { ok: true, data: { checkoutId: record.checkout_id, checkoutUrl: checkout.href, reference: input.reference, status: "open" } };
  } catch { return { ok: false, reason: "response" }; }
}
