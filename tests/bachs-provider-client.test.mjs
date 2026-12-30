import test from "node:test";
import assert from "node:assert/strict";
import { createBachsCheckoutSession } from "../lib/bachs-provider-client.ts";

const base = {
  mode: "sandbox",
  apiKey: `sk_sandbox_${"s".repeat(32)}`,
  amount: "12500.00",
  currency: "NGN",
  fractionDigits: 2,
  reference: "meridian_invoice_123",
  idempotencyKey: "payment_attempt_123",
  customerEmail: "client@example.com",
  successUrl: "https://meridian.example/portal/billing/return",
  cancelUrl: "https://meridian.example/portal/billing",
  expectedOrigin: "https://meridian.example",
};
const payload = {
  checkout_id: "chk_2N3o4P5q6R7s8T9u",
  checkout_url: "https://checkout.bachs.io/c/V8xQ2mZpLj9RfTa",
  status: "open",
  reference: base.reference,
};

test("creates a Bachs sandbox checkout with exact pricing, server reference and stable idempotency key", async () => {
  let request;
  const result = await createBachsCheckoutSession({
    ...base,
    fetchImpl: async (url, options) => {
      request = { url: String(url), options };
      return new Response(JSON.stringify(payload), { status: 201, headers: { "content-type": "application/json" } });
    },
  });
  assert.deepEqual(result, { ok: true, data: {
    checkoutId: payload.checkout_id,
    checkoutUrl: payload.checkout_url,
    reference: base.reference,
    status: "open",
  } });
  assert.equal(request.url, "https://sandbox-api.bachs.io/v1/checkout-sessions");
  assert.equal(request.options.headers.Authorization, `Bearer ${base.apiKey}`);
  assert.equal(request.options.headers["Idempotency-Key"], base.idempotencyKey);
  assert.equal(request.options.redirect, "error");
  assert.deepEqual(JSON.parse(request.options.body), {
    pricing: { currency: "NGN", amount: "12500.00" },
    reference: base.reference,
    customer: { email: base.customerEmail },
    success_url: base.successUrl,
    cancel_url: base.cancelUrl,
  });
});

test("selects live only with a live key and preserves decimal currencies with zero or two fractional digits", async () => {
  let requestedOrigin;
  const result = await createBachsCheckoutSession({
    ...base,
    mode: "live",
    apiKey: `sk_live_${"l".repeat(32)}`,
    amount: "1200",
    currency: "JPY",
    fractionDigits: 0,
    fetchImpl: async (url) => {
      requestedOrigin = new URL(url).origin;
      return new Response(JSON.stringify({ ...payload, checkout_url: payload.checkout_url, reference: base.reference }), { status: 201 });
    },
  });
  assert.equal(result.ok, true);
  assert.equal(requestedOrigin, "https://api.bachs.io");
});

test("rejects unsafe input before any network call", async () => {
  let calls = 0;
  const fetchImpl = async () => { calls += 1; throw new Error("must not call"); };
  const invalidInputs = [
    { apiKey: `sk_live_${"x".repeat(32)}` },
    { amount: "12500.001" },
    { amount: 12500 },
    { currency: "ngn" },
    { reference: "bad reference" },
    { idempotencyKey: "" },
    { successUrl: "https://outside.example/ok" },
    { cancelUrl: "http://meridian.example/back" },
    { customerEmail: "not-an-email" },
  ];
  for (const change of invalidInputs) {
    const result = await createBachsCheckoutSession({ ...base, ...change, fetchImpl });
    assert.equal(result.ok, false);
  }
  assert.equal(calls, 0);
  assert.deepEqual(await createBachsCheckoutSession({ ...base, mode: "live", apiKey: base.apiKey, fetchImpl }), { ok: false, reason: "configuration" });
});

test("treats network and 5xx results as uncertain and never invents a replacement checkout", async () => {
  assert.deepEqual(await createBachsCheckoutSession({ ...base, fetchImpl: async () => { throw new Error("timeout"); } }), { ok: false, reason: "uncertain" });
  assert.deepEqual(await createBachsCheckoutSession({ ...base, fetchImpl: async () => new Response("{}", { status: 503 }) }), { ok: false, reason: "uncertain" });
});

test("rejects malformed or untrusted hosted checkout responses", async () => {
  const invalidResponses = [
    { ...payload, reference: "another_invoice" },
    { ...payload, checkout_id: "not-an-id" },
    { ...payload, checkout_url: "https://attacker.example/c/V8xQ2mZpLj9RfTa" },
    { ...payload, checkout_url: "https://checkout.bachs.io.evil/c/V8xQ2mZpLj9RfTa" },
    { ...payload, checkout_url: "https://checkout.bachs.io/c/V8xQ2mZpLj9RfTa?next=https://evil.example" },
    { ...payload, status: "completed" },
  ];
  for (const value of invalidResponses) {
    const result = await createBachsCheckoutSession({
      ...base,
      fetchImpl: async () => new Response(JSON.stringify(value), { status: 201 }),
    });
    assert.deepEqual(result, { ok: false, reason: "response" });
  }
  assert.deepEqual(await createBachsCheckoutSession({ ...base, fetchImpl: async () => new Response("{", { status: 201 }) }), { ok: false, reason: "response" });
  assert.deepEqual(await createBachsCheckoutSession({ ...base, fetchImpl: async () => new Response("{}", { status: 302 }) }), { ok: false, reason: "provider" });
});
