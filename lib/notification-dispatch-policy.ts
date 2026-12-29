export const MAX_NOTIFICATION_DELIVERY_ATTEMPTS = 5;

export function notificationClaimed(row: unknown, error: unknown, expectedId: string): boolean {
  if (error !== null || !row || typeof row !== "object" || Array.isArray(row)) return false;
  return "id" in row && row.id === expectedId;
}

export function notificationRetryDisposition(attemptCount: unknown): "retry" | "exhausted" | "invalid" {
  if (typeof attemptCount !== "number" || !Number.isSafeInteger(attemptCount) || attemptCount < 1) return "invalid";
  return attemptCount >= MAX_NOTIFICATION_DELIVERY_ATTEMPTS ? "exhausted" : "retry";
}

export function emailPreferenceDecision(value: unknown, recipientId: string, priority: unknown): "enabled" | "disabled" | "unavailable" {
  if (!value || typeof value !== "object" || Array.isArray(value)) return "unavailable";
  const preference = value as Record<string, unknown>;
  if (preference.profile_id !== recipientId || typeof preference.email_enabled !== "boolean" || typeof preference.urgent_email_enabled !== "boolean") return "unavailable";
  if (!preference.email_enabled) return "disabled";
  if (priority === "urgent" && !preference.urgent_email_enabled) return "disabled";
  return "enabled";
}
