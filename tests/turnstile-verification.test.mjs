import test from "node:test";
import assert from "node:assert/strict";
import { verifyTurnstile } from "../lib/turnstile-verification.ts";

test("Turnstile verification posts URL-encoded fields to the fixed endpoint", async () => {
  let request;
  const valid = await verifyTurnstile("token-123", "203.0.113.7", "secret-456", async (url, init) => {
    request = { url, init };
    return new Response(JSON.stringify({ success: true }), { status: 200 });
  });
  assert.equal(valid, true);
  assert.equal(request.url, "https://challenges.cloudflare.com/turnstile/v0/siteverify");
  assert.equal(request.init.method, "POST");
  assert.equal(request.init.headers["Content-Type"], "application/x-www-form-urlencoded");
  assert.equal(request.init.body.get("secret"), "secret-456");
  assert.equal(request.init.body.get("response"), "token-123");
  assert.equal(request.init.body.get("remoteip"), "203.0.113.7");
  assert.ok(request.init.signal instanceof AbortSignal);
});

test("Turnstile verification fails closed without a configured secret or token", async () => {
  let calls = 0;
  const fakeFetch = async () => { calls += 1; return new Response(JSON.stringify({ success: true })); };
  assert.equal(await verifyTurnstile("token", null, "", fakeFetch), false);
  assert.equal(await verifyTurnstile("  ", null, "secret", fakeFetch), false);
  assert.equal(calls, 0);
});

test("Turnstile verification rejects HTTP errors, false success, malformed JSON and oversized replies", async () => {
  const fakeFetch = response => async () => response;
  assert.equal(await verifyTurnstile("token", null, "secret", fakeFetch(new Response("{}", { status: 503 }))), false);
  assert.equal(await verifyTurnstile("token", null, "secret", fakeFetch(new Response(JSON.stringify({ success: false })))), false);
  assert.equal(await verifyTurnstile("token", null, "secret", fakeFetch(new Response("not-json"))), false);
  const oversized = new ReadableStream({
    start(controller) {
      controller.enqueue(new TextEncoder().encode(" ".repeat(10 * 1024)));
      controller.enqueue(new TextEncoder().encode(" ".repeat(7 * 1024)));
      controller.close();
    },
  });
  assert.equal(await verifyTurnstile("token", null, "secret", fakeFetch(new Response(oversized))), false);
});

test("Turnstile verification fails closed on network and timeout failures", async () => {
  assert.equal(await verifyTurnstile("token", null, "secret", async () => { throw new Error("network unavailable"); }), false);
  assert.equal(await verifyTurnstile("token", null, "secret", async () => { throw new DOMException("timed out", "TimeoutError"); }), false);
});
