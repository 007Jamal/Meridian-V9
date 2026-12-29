import test from "node:test";
import assert from "node:assert/strict";
import { createHmac } from "node:crypto";
import { classifyPaystackDelivery, matchPaystackChargeToExpectedPayment, MAX_PAYSTACK_WEBHOOK_BYTES, readPaystackWebhookBody, verifyPaystackChargeWebhook } from "../lib/paystack-webhook-policy.ts";

const secret = "test-only-webhook-secret";
const event = {
  event: "charge.success",
  data: { id: 419283, status: "success", reference: "meridian_invoice_123", amount: 9007199254740, currency: "NGN" },
};

function signed(body) {
  return createHmac("sha512", secret).update(body, "utf8").digest("hex");
}

test("Paystack signature verifies the exact raw body before returning normalized charge facts", () => {
  const body = JSON.stringify(event);
  const result = verifyPaystackChargeWebhook(body, signed(body), secret);
  assert.deepEqual(result, {
    ok: true,
    charge: { event: "charge.success", providerTransactionId: 419283, reference: "meridian_invoice_123", amountMinor: 9007199254740, currency: "NGN" },
  });
});

test("altered, malformed and absent signatures fail closed", () => {
  const body = JSON.stringify(event);
  assert.deepEqual(verifyPaystackChargeWebhook(body + " ", signed(body), secret), { ok: false, reason: "signature" });
  assert.deepEqual(verifyPaystackChargeWebhook(body, "not-a-signature", secret), { ok: false, reason: "signature" });
  assert.deepEqual(verifyPaystackChargeWebhook(body, null, secret), { ok: false, reason: "signature" });
  assert.deepEqual(verifyPaystackChargeWebhook(body, signed(body), null), { ok: false, reason: "configuration" });
  const signedInvalidJson = "{";
  assert.deepEqual(verifyPaystackChargeWebhook(signedInvalidJson, signed(signedInvalidJson), secret), { ok: false, reason: "payload" });
});

test("webhook byte cap accepts the exact boundary and rejects multibyte overflow", () => {
  const template = JSON.stringify({ ...event, padding: "" });
  const remaining = MAX_PAYSTACK_WEBHOOK_BYTES - Buffer.byteLength(template, "utf8");
  const padding = `${remaining % 2 ? "x" : ""}${"é".repeat(Math.floor(remaining / 2))}`;
  const exact = JSON.stringify({ ...event, padding });
  assert.equal(Buffer.byteLength(exact, "utf8"), MAX_PAYSTACK_WEBHOOK_BYTES);
  assert.equal(verifyPaystackChargeWebhook(exact, signed(exact), secret).ok, true);

  const oversized = JSON.stringify({ ...event, padding: "é".repeat(MAX_PAYSTACK_WEBHOOK_BYTES / 2) });
  assert.ok(oversized.length < MAX_PAYSTACK_WEBHOOK_BYTES);
  assert.ok(Buffer.byteLength(oversized, "utf8") > MAX_PAYSTACK_WEBHOOK_BYTES);
  assert.deepEqual(verifyPaystackChargeWebhook(oversized, signed(oversized), secret), { ok: false, reason: "payload" });
});

test("streaming webhook body reader preserves exact UTF-8 signature bytes at the cap", async () => {
  const body = JSON.stringify({ ...event, note: "café" });
  const request = new Request("https://example.test/webhook", { method: "POST", body });
  const result = await readPaystackWebhookBody(request);
  assert.deepEqual(result, { ok: true, rawBody: body });
  assert.equal(verifyPaystackChargeWebhook(result.rawBody, signed(body), secret).ok, true);

  const withBom = `\uFEFF${body}`;
  const bomResult = await readPaystackWebhookBody(new Request("https://example.test/webhook", { method: "POST", body: withBom }));
  assert.deepEqual(bomResult, { ok: true, rawBody: withBom });
  assert.equal(signed(bomResult.rawBody), signed(withBom));

  const exact = "x".repeat(MAX_PAYSTACK_WEBHOOK_BYTES);
  assert.deepEqual(await readPaystackWebhookBody(new Request("https://example.test/webhook", { method: "POST", body: exact })), { ok: true, rawBody: exact });
});

test("streaming webhook body reader cancels an oversized stream and rejects invalid UTF-8", async () => {
  let cancelled = false;
  let chunksSent = 0;
  const oversizedBody = new ReadableStream({
    pull(controller) {
      chunksSent += 1;
      controller.enqueue(chunksSent === 1 ? new Uint8Array(MAX_PAYSTACK_WEBHOOK_BYTES) : new Uint8Array([1]));
    },
    cancel() { cancelled = true; },
  }, { highWaterMark: 0 });
  assert.deepEqual(await readPaystackWebhookBody({ body: oversizedBody }), { ok: false, reason: "too-large" });
  assert.equal(cancelled, true);

  const invalidUtf8 = new ReadableStream({ start(controller) { controller.enqueue(new Uint8Array([0xc3, 0x28])); controller.close(); } });
  assert.deepEqual(await readPaystackWebhookBody({ body: invalidUtf8 }), { ok: false, reason: "invalid-utf8" });
});

test("only successful charge events with safe exact minor-unit and identity fields are accepted", () => {
  const cases = [
    { ...event, event: "transfer.success" },
    { ...event, data: { ...event.data, status: "failed" } },
    { ...event, data: { ...event.data, id: Number.MAX_SAFE_INTEGER + 1 } },
    { ...event, data: { ...event.data, amount: 1.5 } },
    { ...event, data: { ...event.data, amount: Number.MAX_SAFE_INTEGER + 1 } },
    { ...event, data: { ...event.data, currency: "ngn" } },
    { ...event, data: { ...event.data, reference: "unsafe/reference" } },
  ];
  for (const invalid of cases) {
    const body = JSON.stringify(invalid);
    assert.deepEqual(verifyPaystackChargeWebhook(body, signed(body), secret), { ok: false, reason: "payload" });
  }
});

test("repeated delivery classification requires an exact transaction fact match", () => {
  const charge = { event: "charge.success", providerTransactionId: 419283, reference: "meridian_invoice_123", amountMinor: 9007199254740, currency: "NGN" };
  assert.equal(classifyPaystackDelivery([], charge), "new");
  assert.equal(classifyPaystackDelivery([charge], { ...charge },), "duplicate");
  assert.equal(classifyPaystackDelivery([charge], { ...charge, amountMinor: charge.amountMinor + 1 }), "conflict");
  assert.equal(classifyPaystackDelivery([charge], { ...charge, providerTransactionId: charge.providerTransactionId + 1 }), "conflict");
  assert.equal(classifyPaystackDelivery([charge], { ...charge, currency: "USD" }), "conflict");
});

test("signed charge must exactly match server-prepared reference, minor units and currency", () => {
  const charge = { event: "charge.success", providerTransactionId: 419283, reference: "meridian_invoice_123", amountMinor: 9007199254740, currency: "NGN" };
  const expected = { reference: charge.reference, amountMinor: charge.amountMinor, currency: charge.currency };
  assert.deepEqual(matchPaystackChargeToExpectedPayment(charge, expected), { ok: true });
  assert.deepEqual(matchPaystackChargeToExpectedPayment(charge, { ...expected, reference: "another_payment" }), { ok: false, reason: "reference-mismatch" });
  assert.deepEqual(matchPaystackChargeToExpectedPayment(charge, { ...expected, currency: "USD" }), { ok: false, reason: "currency-mismatch" });
  assert.deepEqual(matchPaystackChargeToExpectedPayment(charge, { ...expected, amountMinor: charge.amountMinor - 1 }), { ok: false, reason: "amount-mismatch" });
  assert.deepEqual(matchPaystackChargeToExpectedPayment(charge, { ...expected, amountMinor: Number.MAX_SAFE_INTEGER + 1 }), { ok: false, reason: "expected-payment-invalid" });
});
