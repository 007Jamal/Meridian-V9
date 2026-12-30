import test from "node:test";
import assert from "node:assert/strict";
import { createHmac } from "node:crypto";
import {
  BACHS_WEBHOOK_TIMESTAMP_TOLERANCE_SECONDS,
  MAX_BACHS_WEBHOOK_BYTES,
  readBachsWebhookBody,
  verifyBachsCollectionWebhook,
  verifyBachsWebhookSignature,
} from "../lib/bachs-webhook-policy.ts";

const secret = "test-only-bachs-webhook-secret";
const timestamp = 1_700_000_000;
const body = '{ "event": "collection.succeeded", "data": { "amount": "29.00" } }';
const digest = (payload = body, sentAt = timestamp, key = secret) =>
  createHmac("sha256", key).update(`${sentAt}.`, "utf8").update(payload, "utf8").digest("hex");
const collection = {
  id: "evt_3ab4e0d5d27445cf8a52ab3d8cb8f0b1",
  type: "collection.succeeded",
  created_at: "2026-09-22T10:41:18.402Z",
  organization_id: "acct_7KpQ2mNv4XbR9dLc",
  data: { charge_id: "ch_1a2b3c4d5e6f", reference: "meridian_invoice_123", status: "SUCCEEDED", amount: "75000.00", currency: "NGN" },
};
const v2Headers = (payload, sentAt = timestamp) => ({
  timestamp: null, signature: null, signatureV2: `t=${sentAt},v1=${digest(payload, sentAt)}`,
});

test("verifies Bachs V2 raw-body signature and accepts any valid rotation signature", () => {
  const rotatedSecret = "next-test-only-secret";
  const result = verifyBachsWebhookSignature(body, {
    timestamp: String(timestamp),
    signature: digest(),
    signatureV2: `t=${timestamp},v1=${"a".repeat(64)},v1=${digest(body, timestamp, rotatedSecret)}`,
  }, rotatedSecret, timestamp);
  assert.deepEqual(result, { ok: true, timestamp, version: "v2" });
});

test("verifies legacy timestamp and signature headers", () => {
  assert.deepEqual(verifyBachsWebhookSignature(body, {
    timestamp: String(timestamp), signature: digest(), signatureV2: null,
  }, secret, timestamp), { ok: true, timestamp, version: "v1" });
});

test("rejects altered body, malformed signatures, missing configuration and stale or future timestamps", () => {
  const v2 = (rawBody, sentAt = timestamp, signature = digest(rawBody, sentAt)) => verifyBachsWebhookSignature(rawBody, {
    timestamp: String(sentAt), signature: null, signatureV2: `t=${sentAt},v1=${signature}`,
  }, secret, timestamp);
  assert.deepEqual(v2(`${body} `, timestamp, digest()), { ok: false, reason: "signature" });
  assert.deepEqual(v2(body, timestamp, "bad"), { ok: false, reason: "signature" });
  assert.deepEqual(v2(body, timestamp - BACHS_WEBHOOK_TIMESTAMP_TOLERANCE_SECONDS - 1), { ok: false, reason: "timestamp" });
  assert.deepEqual(v2(body, timestamp + BACHS_WEBHOOK_TIMESTAMP_TOLERANCE_SECONDS + 1), { ok: false, reason: "timestamp" });
  assert.deepEqual(verifyBachsWebhookSignature(body, { timestamp: String(timestamp), signature: digest(), signatureV2: null }, null, timestamp), { ok: false, reason: "configuration" });
  assert.deepEqual(verifyBachsWebhookSignature(body, { timestamp: String(timestamp), signature: "invalid-legacy-value", signatureV2: `t=${timestamp},v1=${digest()}` }, secret, timestamp), { ok: true, timestamp, version: "v2" });
});

test("rejects ambiguous timestamps and malformed rotation lists", () => {
  const invalid = [
    `t=${timestamp},t=${timestamp},v1=${digest()}`,
    `t=${timestamp},v1=${digest()},v2=${digest()}`,
    `t=${timestamp},v1=${"g".repeat(64)}`,
    `t=+${timestamp},v1=${digest()}`,
    `t=${timestamp},v1=${digest()},`,
  ];
  for (const signatureV2 of invalid) {
    assert.equal(verifyBachsWebhookSignature(body, { timestamp: String(timestamp), signature: null, signatureV2 }, secret, timestamp).ok, false);
  }
});

test("enforces the UTF-8 byte cap", () => {
  const oversized = "é".repeat(Math.floor(MAX_BACHS_WEBHOOK_BYTES / 2) + 1);
  assert.deepEqual(verifyBachsWebhookSignature(oversized, { timestamp: String(timestamp), signature: digest(oversized), signatureV2: null }, secret, timestamp), { ok: false, reason: "payload" });
});

test("streaming body reader preserves exact UTF-8 bytes and rejects invalid or oversized streams", async () => {
  const unicodeBody = `${body} /* café */`;
  assert.deepEqual(await readBachsWebhookBody(new Request("https://example.test/webhook", { method: "POST", body: unicodeBody })), { ok: true, rawBody: unicodeBody });
  let cancelled = false;
  let chunksSent = 0;
  const oversized = new ReadableStream({
    pull(controller) {
      chunksSent += 1;
      controller.enqueue(chunksSent === 1 ? new Uint8Array(MAX_BACHS_WEBHOOK_BYTES) : new Uint8Array([1]));
    },
    cancel() { cancelled = true; },
  }, { highWaterMark: 0 });
  assert.deepEqual(await readBachsWebhookBody({ body: oversized }), { ok: false, reason: "too-large" });
  assert.equal(cancelled, true);
  const invalidUtf8 = new ReadableStream({ start(controller) { controller.enqueue(new Uint8Array([0xc3, 0x28])); controller.close(); } });
  assert.deepEqual(await readBachsWebhookBody({ body: invalidUtf8 }), { ok: false, reason: "invalid-utf8" });
});

test("verifies and normalizes exact account-scoped collection events using configured currency precision", () => {
  const rawBody = JSON.stringify(collection);
  const result = verifyBachsCollectionWebhook(rawBody, v2Headers(rawBody), secret, collection.organization_id, { NGN: 2 }, timestamp);
  assert.deepEqual(result, {
    ok: true,
    signatureVersion: "v2",
    charge: {
      provider: "bachs",
      eventType: "collection.succeeded",
      providerTransactionId: collection.id,
      chargeId: collection.data.charge_id,
      reference: "meridian_invoice_123",
      amountMinor: 7_500_000,
      currency: "NGN",
      organizationId: collection.organization_id,
      createdAt: collection.created_at,
    },
  });

  const virtualDeposit = { ...collection, data: { ...collection.data, charge_id: null } };
  const rawDeposit = JSON.stringify(virtualDeposit);
  assert.equal(verifyBachsCollectionWebhook(rawDeposit, v2Headers(rawDeposit), secret, collection.organization_id, { NGN: 2 }, timestamp).ok, true);
});

test("does not normalize non-exact payment states, missing references, wrong accounts or unconfigured amount scales", () => {
  const verify = (value, expectedOrganizationId = collection.organization_id, scales = { NGN: 2 }) => {
    const rawBody = JSON.stringify(value);
    return verifyBachsCollectionWebhook(rawBody, v2Headers(rawBody), secret, expectedOrganizationId, scales, timestamp);
  };
  assert.deepEqual(verify({ ...collection, data: { ...collection.data, status: "ACCEPTED" } }), { ok: false, reason: "payment-status" });
  assert.deepEqual(verify({ ...collection, data: { ...collection.data, status: "OVERPAID" } }), { ok: false, reason: "payment-status" });
  assert.deepEqual(verify({ ...collection, data: { ...collection.data, reference: null } }), { ok: false, reason: "event" });
  assert.deepEqual(verify(collection, "acct_other"), { ok: false, reason: "organization" });
  assert.deepEqual(verify(collection, collection.organization_id, {}), { ok: false, reason: "amount" });
  assert.deepEqual(verify({ ...collection, data: { ...collection.data, amount: "75000.001" } }), { ok: false, reason: "amount" });
});
