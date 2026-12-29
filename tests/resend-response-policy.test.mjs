import test from "node:test";
import assert from "node:assert/strict";
import { readBoundedResendJson, resendAcceptance, resendErrorMessage, resendMessageId } from "../lib/resend-response-policy.ts";

test("Resend response reader accepts small valid JSON", async () => {
  assert.deepEqual(await readBoundedResendJson(new Response(JSON.stringify({ id: "msg_123" }))), { id: "msg_123" });
});

test("Resend response reader rejects malformed, oversized and interrupted bodies", async () => {
  assert.equal(await readBoundedResendJson(new Response("not-json")), null);
  assert.equal(await readBoundedResendJson(new Response(" ".repeat(17 * 1024), { headers: { "content-length": String(17 * 1024) } })), null);
  const streamed = new ReadableStream({
    start(controller) {
      controller.enqueue(new TextEncoder().encode("x".repeat(10 * 1024)));
      controller.enqueue(new TextEncoder().encode("x".repeat(10 * 1024)));
      controller.close();
    },
  });
  assert.equal(await readBoundedResendJson(new Response(streamed)), null);
});

test("Resend response fields accept only bounded strings", () => {
  assert.equal(resendMessageId({ id: "msg_123" }), "msg_123");
  assert.equal(resendMessageId({ id: "x".repeat(256) }), null);
  assert.equal(resendMessageId({ id: 123 }), null);
  assert.equal(resendErrorMessage({ message: " Provider error " }), "Provider error");
  assert.equal(resendErrorMessage({ message: "x".repeat(800) }).length, 500);
  assert.equal(resendErrorMessage(null), "Email provider error.");
});

test("a successful provider response is confirmed only with a bounded message id", () => {
  assert.deepEqual(resendAcceptance({ id: "msg_123" }), { kind: "confirmed", messageId: "msg_123" });
  for (const value of [null, {}, { id: "" }, { id: "x".repeat(256) }, "not-an-object"]) {
    assert.deepEqual(resendAcceptance(value), { kind: "unconfirmed" });
  }
});
