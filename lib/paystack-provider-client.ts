import "server-only";

const PAYSTACK_API_ORIGIN = "https://api.paystack.co";
const PAYSTACK_CHECKOUT_HOST = "checkout.paystack.com";
const REQUEST_TIMEOUT_MS = 10_000;
const referencePattern = /^[A-Za-z0-9_-]{1,100}$/;
const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export type PaystackRequestResult<T> =
  | { ok: true; data: T }
  | { ok: false; reason: "configuration" | "input" | "network" | "provider" | "response" };

export type PaystackInitialization = { authorizationUrl: string; accessCode: string; reference: string };
export type PaystackVerifiedTransaction = {
  providerTransactionId: number;
  reference: string;
  status: "success" | "failed" | "abandoned" | "ongoing" | "pending";
  amountMinor: number;
  currency: string;
};

type FetchLike = typeof fetch;

function validSecret(secret: unknown): secret is string {
  return typeof secret === "string" && secret.trim().length >= 20 && !/\s/.test(secret);
}

function validCallbackUrl(value: unknown, expectedOrigin: unknown) {
  if (typeof value !== "string" || typeof expectedOrigin !== "string") return false;
  try {
    const url = new URL(value);
    const origin = new URL(expectedOrigin);
    return url.protocol === "https:" && origin.protocol === "https:"
      && origin.pathname === "/" && !origin.search && !origin.hash && !origin.username && !origin.password
      && url.origin === origin.origin && !url.username && !url.password && !url.hash;
  } catch {
    return false;
  }
}

async function requestPaystack<T>(input: {
  secret: string;
  path: string;
  method: "GET" | "POST";
  body?: Record<string, unknown>;
  fetchImpl?: FetchLike;
}): Promise<PaystackRequestResult<T>> {
  let response: Response;
  try {
    response = await (input.fetchImpl ?? fetch)(new URL(input.path, PAYSTACK_API_ORIGIN), {
      method: input.method,
      redirect: "error",
      signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
      headers: {
        Accept: "application/json",
        Authorization: `Bearer ${input.secret}`,
        ...(input.body ? { "Content-Type": "application/json" } : {}),
      },
      ...(input.body ? { body: JSON.stringify(input.body) } : {}),
    });
  } catch {
    return { ok: false, reason: "network" };
  }

  let envelope: unknown;
  try { envelope = await response.json(); } catch { return { ok: false, reason: "response" }; }
  if (!response.ok) return { ok: false, reason: "provider" };
  if (!envelope || typeof envelope !== "object" || Array.isArray(envelope)) return { ok: false, reason: "response" };
  const record = envelope as Record<string, unknown>;
  if (record.status !== true) return { ok: false, reason: "provider" };
  return { ok: true, data: record.data as T };
}

/** Server-callable transaction initializer. It performs no request until explicitly invoked. */
export async function initializePaystackTransaction(input: {
  secret: unknown;
  email: unknown;
  amountMinor: unknown;
  currency: unknown;
  reference: unknown;
  callbackUrl: unknown;
  expectedOrigin: unknown;
  fetchImpl?: FetchLike;
}): Promise<PaystackRequestResult<PaystackInitialization>> {
  if (!validSecret(input.secret)) return { ok: false, reason: "configuration" };
  if (typeof input.email !== "string" || input.email.length > 254 || !emailPattern.test(input.email)
    || !Number.isSafeInteger(input.amountMinor) || (input.amountMinor as number) <= 0
    || typeof input.currency !== "string" || !/^[A-Z]{3}$/.test(input.currency)
    || typeof input.reference !== "string" || !referencePattern.test(input.reference)
    || !validCallbackUrl(input.callbackUrl, input.expectedOrigin)) return { ok: false, reason: "input" };

  const result = await requestPaystack<Record<string, unknown>>({
    secret: input.secret,
    path: "/transaction/initialize",
    method: "POST",
    fetchImpl: input.fetchImpl,
    body: { email: input.email, amount: input.amountMinor, currency: input.currency, reference: input.reference, callback_url: input.callbackUrl },
  });
  if (!result.ok) return result;
  const data = result.data;
  if (!data || typeof data !== "object" || Array.isArray(data)
    || data.reference !== input.reference
    || typeof data.access_code !== "string" || !data.access_code.trim() || data.access_code.length > 500
    || typeof data.authorization_url !== "string") return { ok: false, reason: "response" };
  try {
    const url = new URL(data.authorization_url);
    if (url.protocol !== "https:" || url.hostname !== PAYSTACK_CHECKOUT_HOST || url.port || url.username || url.password) return { ok: false, reason: "response" };
    return { ok: true, data: { authorizationUrl: url.href, accessCode: data.access_code, reference: input.reference } };
  } catch {
    return { ok: false, reason: "response" };
  }
}

/** Verify a provider reference. Callers must still match amount and currency to a trusted attempt. */
export async function verifyPaystackTransaction(input: {
  secret: unknown;
  reference: unknown;
  fetchImpl?: FetchLike;
}): Promise<PaystackRequestResult<PaystackVerifiedTransaction>> {
  if (!validSecret(input.secret)) return { ok: false, reason: "configuration" };
  if (typeof input.reference !== "string" || !referencePattern.test(input.reference)) return { ok: false, reason: "input" };
  const result = await requestPaystack<Record<string, unknown>>({
    secret: input.secret,
    path: `/transaction/verify/${encodeURIComponent(input.reference)}`,
    method: "GET",
    fetchImpl: input.fetchImpl,
  });
  if (!result.ok) return result;
  const data = result.data;
  if (!data || typeof data !== "object" || Array.isArray(data)
    || data.reference !== input.reference
    || !Number.isSafeInteger(data.id) || (data.id as number) <= 0
    || !Number.isSafeInteger(data.amount) || (data.amount as number) <= 0
    || typeof data.currency !== "string" || !/^[A-Z]{3}$/.test(data.currency)
    || typeof data.status !== "string" || !["success", "failed", "abandoned", "ongoing", "pending"].includes(data.status)) {
    return { ok: false, reason: "response" };
  }
  return { ok: true, data: { providerTransactionId: data.id as number, reference: input.reference, status: data.status as PaystackVerifiedTransaction["status"], amountMinor: data.amount as number, currency: data.currency } };
}
