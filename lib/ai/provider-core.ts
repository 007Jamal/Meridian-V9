export type AiRole = "system" | "user" | "assistant";
export type AiMessage = { role: AiRole; content: string };
export type AiCompletion = {
  content: string;
  model: string;
  usage: { inputTokens: number; outputTokens: number } | null;
};

export type AiProviderFailureCode = "unavailable" | "timeout" | "rejected" | "invalid_request" | "invalid_response";

export class AiProviderError extends Error {
  readonly code: AiProviderFailureCode;
  constructor(code: AiProviderFailureCode) {
    super(code === "timeout" ? "AI provider timed out." : code === "rejected" ? "AI provider rejected the request." : code === "invalid_request" ? "AI request is invalid." : code === "invalid_response" ? "AI provider returned an invalid response." : "AI provider is unavailable.");
    this.name = "AiProviderError";
    this.code = code;
  }
}

export interface AiProvider {
  complete(messages: AiMessage[], options?: { maxOutputTokens?: number; timeoutMs?: number }): Promise<AiCompletion>;
}

export async function readBoundedJson(response: Response): Promise<unknown> {
  const maxBytes = 200_000;
  const declaredLength = response.headers.get("content-length");
  if (declaredLength && /^\d+$/.test(declaredLength) && Number(declaredLength) > maxBytes) throw new AiProviderError("invalid_response");
  if (!response.body) throw new AiProviderError("invalid_response");
  const reader = response.body.getReader();
  const chunks: Uint8Array[] = [];
  let total = 0;
  try {
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      total += value.byteLength;
      if (total > maxBytes) {
        await reader.cancel().catch(() => undefined);
        throw new AiProviderError("invalid_response");
      }
      chunks.push(value);
    }
  } finally {
    reader.releaseLock();
  }
  const bytes = new Uint8Array(total);
  let offset = 0;
  for (const chunk of chunks) { bytes.set(chunk, offset); offset += chunk.byteLength; }
  try { return JSON.parse(new TextDecoder().decode(bytes)) as unknown; }
  catch { throw new AiProviderError("invalid_response"); }
}

export function validMessages(messages: unknown): messages is AiMessage[] {
  if (!Array.isArray(messages) || messages.length < 1 || messages.length > 20) return false;
  let total = 0;
  for (const message of messages) {
    if (!message || typeof message !== "object" || !["system", "user", "assistant"].includes(message.role) || typeof message.content !== "string") return false;
    const length = message.content.trim().length;
    if (length < 1 || length > 10_000) return false;
    total += length;
    if (total > 30_000) return false;
  }
  return true;
}

export function tokenCount(value: unknown) {
  return Number.isSafeInteger(value) && Number(value) >= 0 ? Number(value) : null;
}

export function providerCredentialReady(value: unknown): value is string {
  return typeof value === "string" && value.trim().length > 0;
}

export type AiUsageGateInput = {
  manualEnabled: boolean;
  policy: {
    currency: string;
    userDailyTokenLimit: number;
    conversationTokenLimit: number;
    warningBalanceMinor: number;
    criticalBalanceMinor: number;
    balanceMaxAgeMs: number;
  };
  usage: { userDailyTokens: number | null; conversationTokens: number | null };
  balance: { amountMinor: number; currency: string; checkedAt: string } | null;
  request: { inputTokens: number; maxOutputTokens: number };
  nowMs: number;
};

export type AiUsageGateDecision =
  | { allowed: true; status: "normal" | "warning" }
  | { allowed: false; reason: "manual_disabled" | "invalid_policy" | "usage_unavailable" | "invalid_request" | "balance_unavailable" | "balance_stale" | "currency_mismatch" | "critical_balance" | "user_daily_limit" | "conversation_limit" };

function nonnegativeSafeInteger(value: unknown): value is number {
  return Number.isSafeInteger(value) && Number(value) >= 0;
}

function positiveSafeInteger(value: unknown): value is number {
  return Number.isSafeInteger(value) && Number(value) > 0;
}

export function evaluateAiUsage(input: AiUsageGateInput): AiUsageGateDecision {
  if (input.manualEnabled !== true) return { allowed: false, reason: "manual_disabled" };
  const { policy, usage, balance, request } = input;
  if (!policy || !/^[A-Z]{3}$/.test(policy.currency) || !positiveSafeInteger(policy.userDailyTokenLimit) || !positiveSafeInteger(policy.conversationTokenLimit) || !nonnegativeSafeInteger(policy.criticalBalanceMinor) || !nonnegativeSafeInteger(policy.warningBalanceMinor) || policy.warningBalanceMinor < policy.criticalBalanceMinor || !positiveSafeInteger(policy.balanceMaxAgeMs)) return { allowed: false, reason: "invalid_policy" };
  if (!usage || !nonnegativeSafeInteger(usage.userDailyTokens) || !nonnegativeSafeInteger(usage.conversationTokens)) return { allowed: false, reason: "usage_unavailable" };
  if (!request || !positiveSafeInteger(request.inputTokens) || !positiveSafeInteger(request.maxOutputTokens) || !Number.isSafeInteger(input.nowMs)) return { allowed: false, reason: "invalid_request" };
  if (!balance || !nonnegativeSafeInteger(balance.amountMinor) || typeof balance.currency !== "string" || typeof balance.checkedAt !== "string") return { allowed: false, reason: "balance_unavailable" };
  if (balance.currency !== policy.currency) return { allowed: false, reason: "currency_mismatch" };
  const checkedAt = Date.parse(balance.checkedAt);
  if (!Number.isFinite(checkedAt) || checkedAt > input.nowMs || input.nowMs - checkedAt > policy.balanceMaxAgeMs) return { allowed: false, reason: "balance_stale" };
  if (balance.amountMinor <= policy.criticalBalanceMinor) return { allowed: false, reason: "critical_balance" };
  const reservation = request.inputTokens + request.maxOutputTokens;
  if (!Number.isSafeInteger(reservation) || usage.userDailyTokens + reservation > policy.userDailyTokenLimit) return { allowed: false, reason: "user_daily_limit" };
  if (usage.conversationTokens + reservation > policy.conversationTokenLimit) return { allowed: false, reason: "conversation_limit" };
  return { allowed: true, status: balance.amountMinor <= policy.warningBalanceMinor ? "warning" : "normal" };
}

export type AiUsagePolicyDraft = {
  currency: string;
  userDailyTokenLimit: number;
  conversationTokenLimit: number;
  warningBalanceMinor: number;
  criticalBalanceMinor: number;
  balanceMaxAgeMs: number;
};

export function prepareAiUsagePolicy(inputValue: unknown): { ok: true; policy: AiUsagePolicyDraft } | { ok: false; error: string } {
  if (!inputValue || typeof inputValue !== "object" || Array.isArray(inputValue)) return { ok: false, error: "Enter a complete usage policy draft." };
  const input = inputValue as Record<string, unknown>;
  if ([input.currency, input.userDailyTokenLimit, input.conversationTokenLimit, input.warningBalanceMinor, input.criticalBalanceMinor, input.balanceMaxAgeMinutes].some((value) => typeof value !== "string")) return { ok: false, error: "Usage policy fields must be entered as text values." };
  const currencyValue = input.currency as string;
  const userDailyTokenLimit = input.userDailyTokenLimit as string;
  const conversationTokenLimit = input.conversationTokenLimit as string;
  const warningBalanceMinor = input.warningBalanceMinor as string;
  const criticalBalanceMinor = input.criticalBalanceMinor as string;
  const balanceMaxAgeMinutes = input.balanceMaxAgeMinutes as string;
  const currency = currencyValue.trim().toUpperCase();
  const values = {
    userDailyTokenLimit: Number(userDailyTokenLimit),
    conversationTokenLimit: Number(conversationTokenLimit),
    warningBalanceMinor: Number(warningBalanceMinor),
    criticalBalanceMinor: Number(criticalBalanceMinor),
    balanceMaxAgeMinutes: Number(balanceMaxAgeMinutes),
  };
  if (!/^[A-Z]{3}$/.test(currency)) return { ok: false, error: "Enter a three-letter currency code from the provider configuration." };
  if (!positiveSafeInteger(values.userDailyTokenLimit) || !positiveSafeInteger(values.conversationTokenLimit)) return { ok: false, error: "Daily and conversation token limits must be positive whole numbers." };
  if (!warningBalanceMinor.trim() || !criticalBalanceMinor.trim()) return { ok: false, error: "Enter both balance thresholds in provider minor units." };
  if (!nonnegativeSafeInteger(values.warningBalanceMinor) || !nonnegativeSafeInteger(values.criticalBalanceMinor) || values.warningBalanceMinor < values.criticalBalanceMinor) return { ok: false, error: "Balance thresholds must be non-negative whole minor units, with warning at or above critical." };
  if (!positiveSafeInteger(values.balanceMaxAgeMinutes) || !Number.isSafeInteger(values.balanceMaxAgeMinutes * 60_000)) return { ok: false, error: "Balance evidence age must be a positive whole number of minutes." };
  return { ok: true, policy: { currency, userDailyTokenLimit: values.userDailyTokenLimit, conversationTokenLimit: values.conversationTokenLimit, warningBalanceMinor: values.warningBalanceMinor, criticalBalanceMinor: values.criticalBalanceMinor, balanceMaxAgeMs: values.balanceMaxAgeMinutes * 60_000 } };
}

/** Local review artifact only; this does not persist or apply AI controls. */
export function aiUsagePolicyPreparationMarkdown(policy: AiUsagePolicyDraft) {
  return [
    "# AI usage policy proposal",
    "",
    "**Status: unapproved local preparation.** This proposal is not saved or enforced. It is not evidence of provider balance, usage, cost, health or acceptance.",
    "",
    `- Provider balance currency: ${policy.currency}`,
    `- Daily token limit per user: ${policy.userDailyTokenLimit}`,
    `- Token limit per conversation: ${policy.conversationTokenLimit}`,
    `- Warning balance threshold: ${policy.warningBalanceMinor} ${policy.currency} minor units`,
    `- Critical balance cutoff: ${policy.criticalBalanceMinor} ${policy.currency} minor units`,
    `- Maximum balance evidence age: ${policy.balanceMaxAgeMs / 60_000} minutes`,
    "",
    "Confirm the provider's balance denomination and currency exponent before use. Limits, thresholds and manual-disable behavior require authorized review, persistence, audit and staging acceptance before any AI request can use them.",
    "",
  ].join("\n");
}

export type AiContextAudience = "public" | "client" | "internal";
export type AiContextActor = {
  profileId: string | null;
  role: "super_admin" | "admin" | "staff" | "client" | null;
  permissions: readonly string[];
  organizationIds: readonly string[];
  projectIds: readonly string[];
  departmentId: string | null;
};
export type AiContextRecord = {
  visibility: "public" | "client" | "internal" | "hr" | "finance" | "restricted";
  published: boolean;
  clientVisible: boolean;
  internalVisible: boolean;
  ownerProfileId: string | null;
  organizationId: string | null;
  projectId: string | null;
  departmentId: string | null;
};

function nullableString(value: unknown): value is string | null {
  return value === null || (typeof value === "string" && value.length > 0);
}

function stringArray(value: unknown): value is readonly string[] {
  return Array.isArray(value) && value.every((entry) => typeof entry === "string" && entry.length > 0);
}

export function aiContextAllowed(audienceValue: unknown, actorValue: unknown, recordValue: unknown): boolean {
  if (typeof audienceValue !== "string" || !["public", "client", "internal"].includes(audienceValue)) return false;
  if (!actorValue || typeof actorValue !== "object" || Array.isArray(actorValue) || !recordValue || typeof recordValue !== "object" || Array.isArray(recordValue)) return false;
  const actorRecord = actorValue as Record<string, unknown>;
  const contextRecord = recordValue as Record<string, unknown>;
  const actorRoles = ["super_admin", "admin", "staff", "client"];
  const visibilities = ["public", "client", "internal", "hr", "finance", "restricted"];
  if (!nullableString(actorRecord.profileId) || (actorRecord.role !== null && (typeof actorRecord.role !== "string" || !actorRoles.includes(actorRecord.role))) || !stringArray(actorRecord.permissions) || !stringArray(actorRecord.organizationIds) || !stringArray(actorRecord.projectIds) || !nullableString(actorRecord.departmentId)) return false;
  if (typeof contextRecord.visibility !== "string" || !visibilities.includes(contextRecord.visibility) || typeof contextRecord.published !== "boolean" || typeof contextRecord.clientVisible !== "boolean" || typeof contextRecord.internalVisible !== "boolean" || !nullableString(contextRecord.ownerProfileId) || !nullableString(contextRecord.organizationId) || !nullableString(contextRecord.projectId) || !nullableString(contextRecord.departmentId)) return false;
  const audience = audienceValue as AiContextAudience;
  const actor = actorRecord as unknown as AiContextActor;
  const record = contextRecord as unknown as AiContextRecord;
  if (record.visibility === "public") return record.published;
  if (audience === "public" || !actor.profileId) return false;
  if (audience === "client") {
    if (actor.role !== "client" || record.visibility !== "client" || !record.clientVisible) return false;
    const scoped = record.ownerProfileId !== null || record.organizationId !== null || record.projectId !== null;
    return scoped
      && (record.ownerProfileId === null || record.ownerProfileId === actor.profileId)
      && (record.organizationId === null || actor.organizationIds.includes(record.organizationId))
      && (record.projectId === null || actor.projectIds.includes(record.projectId));
  }
  if (!["super_admin", "admin", "staff"].includes(actor.role ?? "") || !actor.permissions.includes("ai.internal_context") || record.visibility !== "internal" || !record.internalVisible) return false;
  const hasScope = record.projectId !== null || record.departmentId !== null;
  return hasScope
    && (record.projectId === null || actor.projectIds.includes(record.projectId))
    && (record.departmentId === null || actor.departmentId === record.departmentId);
}
