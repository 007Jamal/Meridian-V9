import test from "node:test";
import assert from "node:assert/strict";
import { AiProviderError, providerCredentialReady, readBoundedJson, tokenCount, validMessages } from "../lib/ai/provider-core.ts";

test("AI input validation enforces role, message count, per-message and total bounds", () => {
  assert.equal(validMessages([{ role: "user", content: " hello " }]), true);
  assert.equal(validMessages([]), false);
  assert.equal(validMessages(Array.from({ length: 21 }, () => ({ role: "user", content: "x" }))), false);
  assert.equal(validMessages([{ role: "admin", content: "hello" }]), false);
  assert.equal(validMessages([{ role: "user", content: "   " }]), false);
  assert.equal(validMessages([{ role: "user", content: "x".repeat(10_001) }]), false);
  assert.equal(validMessages(Array.from({ length: 4 }, () => ({ role: "user", content: "x".repeat(7_501) }))), false);
});

test("bounded response reader accepts valid JSON under the byte ceiling", async () => {
  assert.deepEqual(await readBoundedJson(new Response('{"ok":true}')), { ok: true });
});

test("bounded response reader rejects malformed JSON and an oversized declared body", async () => {
  await assert.rejects(readBoundedJson(new Response("{")), error => error instanceof AiProviderError && error.code === "invalid_response");
  const declaredOversize = new Response("{}", { headers: { "content-length": "200001" } });
  await assert.rejects(readBoundedJson(declaredOversize), error => error instanceof AiProviderError && error.code === "invalid_response");
});

test("bounded response reader rejects oversized streamed bodies without parsing them", async () => {
  const oversized = new Response(new ReadableStream({ start(controller) { controller.enqueue(new Uint8Array(200_001)); controller.close(); } }));
  await assert.rejects(readBoundedJson(oversized), error => error instanceof AiProviderError && error.code === "invalid_response");
});

test("provider token counts accept only safe non-negative integers", () => {
  assert.equal(tokenCount(0), 0);
  assert.equal(tokenCount(12), 12);
  assert.equal(tokenCount(-1), null);
  assert.equal(tokenCount(Number.MAX_SAFE_INTEGER + 1), null);
  assert.equal(tokenCount("12"), null);
});

test("provider readiness checks presence without exposing or validating the secret", () => {
  assert.equal(providerCredentialReady(undefined), false);
  assert.equal(providerCredentialReady("  \n "), false);
  assert.equal(providerCredentialReady("configured-secret"), true);
});
