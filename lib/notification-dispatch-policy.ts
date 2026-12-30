export const MAX_NOTIFICATION_DELIVERY_ATTEMPTS = 5;
export const NOTIFICATION_PROCESSING_STALE_AFTER_MS = 10 * 60_000;
const NOTIFICATION_RETRY_DELAYS_MS = [0, 60_000, 5 * 60_000, 30 * 60_000, 2 * 60 * 60_000] as const;

export function notificationClaimed(row: unknown, error: unknown, expectedId: string): boolean {
  if (error !== null || !row || typeof row !== "object" || Array.isArray(row)) return false;
  return "id" in row && row.id === expectedId;
}

export function notificationRetryDisposition(attemptCount: unknown): "retry" | "exhausted" | "invalid" {
  if (typeof attemptCount !== "number" || !Number.isSafeInteger(attemptCount) || attemptCount < 1) return "invalid";
  return attemptCount >= MAX_NOTIFICATION_DELIVERY_ATTEMPTS ? "exhausted" : "retry";
}

export function notificationRetryEligibilityFilter(now = new Date()): string {
  if (!(now instanceof Date) || !Number.isFinite(now.getTime())) throw new TypeError("A valid retry reference time is required.");
  const clauses = ["and(attempt_count.eq.0,last_attempt_at.is.null)"];
  for (let attempts = 1; attempts < MAX_NOTIFICATION_DELIVERY_ATTEMPTS; attempts += 1) {
    const cutoff = new Date(now.getTime() - NOTIFICATION_RETRY_DELAYS_MS[attempts]).toISOString();
    clauses.push(`and(attempt_count.eq.${attempts},last_attempt_at.lt.${cutoff})`);
  }
  return clauses.join(",");
}

export function notificationStaleProcessingCutoff(now = new Date()): string {
  if (!(now instanceof Date) || !Number.isFinite(now.getTime())) throw new TypeError("A valid stale-job reference time is required.");
  return new Date(now.getTime() - NOTIFICATION_PROCESSING_STALE_AFTER_MS).toISOString();
}

export function emailPreferenceDecision(value: unknown, recipientId: string, priority: unknown): "enabled" | "disabled" | "unavailable" {
  if (!value || typeof value !== "object" || Array.isArray(value)) return "unavailable";
  const preference = value as Record<string, unknown>;
  if (preference.profile_id !== recipientId || typeof preference.email_enabled !== "boolean" || typeof preference.urgent_email_enabled !== "boolean") return "unavailable";
  if (!preference.email_enabled) return "disabled";
  if (priority === "urgent" && !preference.urgent_email_enabled) return "disabled";
  return "enabled";
}
