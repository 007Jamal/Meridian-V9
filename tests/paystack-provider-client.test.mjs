import test from "node:test";
import assert from "node:assert/strict";
import { initializePaystackTransaction, verifyPaystackTransaction } from "../lib/paystack-provider-client.ts";

const secret = "sk_test_meridian_only_for_tests_123456";
const initInput = { secret, email: "client@example.test", amountMinor: 7850, currency: "NGN", reference: "ms_invoice_2026", callbackUrl: "https://meridian.example/portal/payment-return", expectedOrigin: "https://meridian.example" };

function response(data, status = 200) {
  return new Response(JSON.stringify(data), { status, headers: { "content-type": "application/json" } });
}

test("initializes only a bounded server-owned Paystack request and accepts the exact checkout host", async () => {
  let request;
  const result = await initializePaystackTransaction({ ...initInput, fetchImpl: async (url, options) => {
    request = { url: String(url), options };
    return response({ status: true, data: { authorization_url: "https://checkout.paystack.com/session_123", access_code: "access_123", reference: initInput.reference } });
  } });

  assert.deepEqual(result, { ok: true, data: { authorizationUrl: "https://checkout.paystack.com/session_123", accessCode: "access_123", reference: initInput.reference } });
  assert.equal(request.url, "https://api.paystack.co/transaction/initialize");
  assert.equal(request.options.method, "POST");
  assert.equal(request.options.redirect, "error");
  assert.equal(request.options.headers.Authorization, `Bearer ${secret}`);
  assert.deepEqual(JSON.parse(request.options.body), { email: initInput.email, amount: 7850, currency: "NGN", reference: initInput.reference, callback_url: initInput.callbackUrl });
});

test("rejects malformed initialization input before making a provider request", async () => {
  let called = false;
  const fetchImpl = async () => { called = true; return response({ status: true }); };
  assert.deepEqual(await initializePaystackTransaction({ ...initInput, amountMinor: 1.5, fetchImpl }), { ok: false, reason: "input" });
  assert.deepEqual(await initializePaystackTransaction({ ...initInput, callbackUrl: "http://attacker.example/return", fetchImpl }), { ok: false, reason: "input" });
  assert.deepEqual(await initializePaystackTransaction({ ...initInput, callbackUrl: "https://attacker.example/return", fetchImpl }), { ok: false, reason: "input" });
  assert.deepEqual(await initializePaystackTransaction({ ...initInput, secret: "", fetchImpl }), { ok: false, reason: "configuration" });
  assert.equal(called, false);
});

test("rejects mismatched references, malformed responses and non-Paystack checkout URLs", async () => {
  for (const data of [
    { authorization_url: "https://checkout.paystack.com/a", access_code: "a", reference: "other_reference" },
    { authorization_url: "https://checkout.paystack.com.evil.example/a", access_code: "a", reference: initInput.reference },
    { authorization_url: "http://checkout.paystack.com/a", access_code: "a", reference: initInput.reference },
    { authorization_url: "https://checkout.paystack.com:444/a", access_code: "a", reference: initInput.reference },
    { authorization_url: "https://checkout.paystack.com/a", access_code: " ", reference: initInput.reference },
  ]) {
    const result = await initializePaystackTransaction({ ...initInput, fetchImpl: async () => response({ status: true, data }) });
    assert.deepEqual(result, { ok: false, reason: "response" });
  }
});

test("verifies the exact reference and returns provider facts for trusted-attempt comparison", async () => {
  let request;
  const result = await verifyPaystackTransaction({ secret, reference: initInput.reference, fetchImpl: async (url, options) => {
    request = { url: String(url), options };
    return response({ status: true, data: { id: 41823, reference: initInput.reference, status: "success", amount: 7850, currency: "NGN" } });
  } });
  assert.deepEqual(result, { ok: true, data: { providerTransactionId: 41823, reference: initInput.reference, status: "success", amountMinor: 7850, currency: "NGN" } });
  assert.equal(request.url, `https://api.paystack.co/transaction/verify/${initInput.reference}`);
  assert.equal(request.options.method, "GET");
  assert.equal(request.options.body, undefined);
});

test("returns bounded failures for provider and network errors", async () => {
  assert.deepEqual(await verifyPaystackTransaction({ secret, reference: initInput.reference, fetchImpl: async () => response({ status: false, message: "private provider details" }) }), { ok: false, reason: "provider" });
  assert.deepEqual(await verifyPaystackTransaction({ secret, reference: initInput.reference, fetchImpl: async () => { throw new Error("secret-containing network error"); } }), { ok: false, reason: "network" });
});
