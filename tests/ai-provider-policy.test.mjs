import test from "node:test";
import assert from "node:assert/strict";
import { AiProviderError, aiContextAllowed, aiUsagePolicyPreparationMarkdown, evaluateAiUsage, prepareAiUsagePolicy, providerCredentialReady, readBoundedJson, tokenCount, validMessages } from "../lib/ai/provider-core.ts";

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

const contextActor = (overrides = {}) => ({ profileId: "profile-a", role: "client", permissions: [], organizationIds: ["org-a"], projectIds: ["project-a"], departmentId: null, ...overrides });
const contextRecord = (overrides = {}) => ({ visibility: "client", published: false, clientVisible: true, internalVisible: false, ownerProfileId: "profile-a", organizationId: null, projectId: null, departmentId: null, ...overrides });

test("public AI may use published public context but no private or unpublished record", () => {
  assert.equal(aiContextAllowed("public", contextActor({ profileId: null, role: null }), contextRecord({ visibility: "public", published: true })), true);
  assert.equal(aiContextAllowed("public", contextActor({ profileId: null, role: null }), contextRecord({ visibility: "client", published: true })), false);
  assert.equal(aiContextAllowed("public", contextActor({ profileId: null, role: null }), contextRecord({ visibility: "public", published: false })), false);
  assert.equal(aiContextAllowed("public", contextActor({ profileId: null, role: null }), contextRecord({ visibility: "public", published: "true" })), false);
  assert.equal(aiContextAllowed("public", null, contextRecord({ visibility: "public", published: true })), false);
});

test("client AI context requires client role, client visibility and every recorded owner scope", () => {
  assert.equal(aiContextAllowed("client", contextActor(), contextRecord()), true);
  assert.equal(aiContextAllowed("client", contextActor({ role: "staff" }), contextRecord()), false);
  assert.equal(aiContextAllowed("client", contextActor(), contextRecord({ clientVisible: false })), false);
  assert.equal(aiContextAllowed("client", contextActor(), contextRecord({ ownerProfileId: "profile-b" })), false);
  assert.equal(aiContextAllowed("client", contextActor(), contextRecord({ organizationId: "org-b" })), false);
  assert.equal(aiContextAllowed("client", contextActor(), contextRecord({ projectId: "project-b" })), false);
});

test("internal AI context requires an internal role, explicit permission and matching assignment", () => {
  const staff = contextActor({ role: "staff", permissions: ["ai.internal_context"], departmentId: "dept-a" });
  assert.equal(aiContextAllowed("internal", staff, contextRecord({ visibility: "internal", internalVisible: true, ownerProfileId: null, departmentId: "dept-a" })), true);
  assert.equal(aiContextAllowed("internal", contextActor({ role: "admin", permissions: [] }), contextRecord({ visibility: "internal", internalVisible: true, ownerProfileId: null, departmentId: "dept-a" })), false);
  assert.equal(aiContextAllowed("internal", staff, contextRecord({ visibility: "internal", internalVisible: true, ownerProfileId: null, departmentId: "dept-b" })), false);
  assert.equal(aiContextAllowed("internal", staff, contextRecord({ visibility: "hr", internalVisible: true, ownerProfileId: null, departmentId: "dept-a" })), false);
  assert.equal(aiContextAllowed("internal", staff, contextRecord({ visibility: "finance", internalVisible: true, ownerProfileId: null, departmentId: "dept-a" })), false);
  assert.equal(aiContextAllowed("internal", { ...staff, permissions: null }, contextRecord({ visibility: "internal", internalVisible: true, ownerProfileId: null, departmentId: "dept-a" })), false);
  assert.equal(aiContextAllowed("internal", staff, contextRecord({ visibility: "internal", internalVisible: "true", ownerProfileId: null, departmentId: "dept-a" })), false);
});

test("AI usage policy preparation normalizes provider currency and converts balance age", () => {
  assert.deepEqual(prepareAiUsagePolicy({ currency: " ngn ", userDailyTokenLimit: "1000", conversationTokenLimit: "4000", warningBalanceMinor: "5000", criticalBalanceMinor: "1000", balanceMaxAgeMinutes: "15" }), {
    ok: true,
    policy: { currency: "NGN", userDailyTokenLimit: 1000, conversationTokenLimit: 4000, warningBalanceMinor: 5000, criticalBalanceMinor: 1000, balanceMaxAgeMs: 900_000 },
  });
});

test("AI usage policy review copy keeps proposed limits unapproved and discloses minor units", () => {
  const result = prepareAiUsagePolicy({ currency: "ngn", userDailyTokenLimit: "5000", conversationTokenLimit: "2000", warningBalanceMinor: "100", criticalBalanceMinor: "50", balanceMaxAgeMinutes: "15" });
  assert.equal(result.ok, true);
  if (!result.ok) return;
  const markdown = aiUsagePolicyPreparationMarkdown(result.policy);
  assert.match(markdown, /Status: unapproved local preparation/);
  assert.match(markdown, /Daily token limit per user: 5000/);
  assert.match(markdown, /Warning balance threshold: 100 NGN minor units/);
  assert.match(markdown, /Maximum balance evidence age: 15 minutes/);
  assert.match(markdown, /not evidence of provider balance, usage, cost, health or acceptance/);
  assert.match(markdown, /Confirm the provider's balance denomination and currency exponent/);
});

test("AI usage policy preparation rejects invalid currency, fractional limits and reversed thresholds", () => {
  const valid = { currency: "USD", userDailyTokenLimit: "1000", conversationTokenLimit: "4000", warningBalanceMinor: "5000", criticalBalanceMinor: "1000", balanceMaxAgeMinutes: "15" };
  assert.equal(prepareAiUsagePolicy({ ...valid, currency: "US" }).ok, false);
  assert.equal(prepareAiUsagePolicy({ ...valid, userDailyTokenLimit: "1000.5" }).ok, false);
  assert.equal(prepareAiUsagePolicy({ ...valid, warningBalanceMinor: "" }).ok, false);
  assert.equal(prepareAiUsagePolicy({ ...valid, warningBalanceMinor: "500", criticalBalanceMinor: "1000" }).ok, false);
  assert.equal(prepareAiUsagePolicy({ ...valid, balanceMaxAgeMinutes: "999999999999999999" }).ok, false);
  assert.equal(prepareAiUsagePolicy(null).ok, false);
  assert.equal(prepareAiUsagePolicy({ ...valid, currency: 123 }).ok, false);
});
