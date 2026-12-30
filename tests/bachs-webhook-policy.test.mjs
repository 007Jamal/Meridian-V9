import test from "node:test";
import assert from "node:assert/strict";
import { createHmac } from "node:crypto";
import {
  BACHS_WEBHOOK_TIMESTAMP_TOLERANCE_SECONDS,
  MAX_BACHS_WEBHOOK_BYTES,
  readBachsWebhookBody,
  verifyBachsWebhookSignature,
} from "../lib/bachs-webhook-policy.ts";

const secret = "test-only-bachs-webhook-secret";
const timestamp = 1_700_000_000;
const body = '{ "event": "collection.succeeded", "data": { "amount": "29.00" } }';
const digest = (payload = body, sentAt = timestamp, key = secret) =>
  createHmac("sha256", key).update(`${sentAt}.`, "utf8").update(payload, "utf8").digest("hex");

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
