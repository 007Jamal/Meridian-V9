import test from "node:test";
import assert from "node:assert/strict";
import { AiProviderError, evaluateAiUsage, providerCredentialReady, readBoundedJson, tokenCount, validMessages } from "../lib/ai/provider-core.ts";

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

const usageInput = () => ({
  manualEnabled: true,
  policy: { currency: "NGN", userDailyTokenLimit: 10_000, conversationTokenLimit: 4_000, warningBalanceMinor: 50_000, criticalBalanceMinor: 10_000, balanceMaxAgeMs: 15 * 60_000 },
  usage: { userDailyTokens: 1_000, conversationTokens: 500 },
  balance: { amountMinor: 100_000, currency: "NGN", checkedAt: "2026-01-02T10:00:00.000Z" },
  request: { inputTokens: 500, maxOutputTokens: 1_000 },
  nowMs: Date.parse("2026-01-02T10:05:00.000Z"),
});

test("AI usage gate allows a current, within-budget request without inventing cost", () => {
  assert.deepEqual(evaluateAiUsage(usageInput()), { allowed: true, status: "normal" });
});

test("AI usage gate blocks manual disable, missing evidence, stale balance and currency mismatch", () => {
  const disabled = usageInput(); disabled.manualEnabled = false;
  assert.equal(evaluateAiUsage(disabled).reason, "manual_disabled");
  const missingUsage = usageInput(); missingUsage.usage.userDailyTokens = null;
  assert.equal(evaluateAiUsage(missingUsage).reason, "usage_unavailable");
  const staleBalance = usageInput(); staleBalance.balance.checkedAt = "2026-01-02T09:00:00.000Z";
  assert.equal(evaluateAiUsage(staleBalance).reason, "balance_stale");
  const wrongCurrency = usageInput(); wrongCurrency.balance.currency = "USD";
  assert.equal(evaluateAiUsage(wrongCurrency).reason, "currency_mismatch");
});

test("AI usage gate reserves the full request budget and honors critical/warning balance limits", () => {
  const userLimit = usageInput(); userLimit.usage.userDailyTokens = 9_000;
  assert.equal(evaluateAiUsage(userLimit).reason, "user_daily_limit");
  const conversationLimit = usageInput(); conversationLimit.usage.conversationTokens = 3_000;
  assert.equal(evaluateAiUsage(conversationLimit).reason, "conversation_limit");
  const critical = usageInput(); critical.balance.amountMinor = 10_000;
  assert.equal(evaluateAiUsage(critical).reason, "critical_balance");
  const warning = usageInput(); warning.balance.amountMinor = 50_000;
  assert.deepEqual(evaluateAiUsage(warning), { allowed: true, status: "warning" });
});
