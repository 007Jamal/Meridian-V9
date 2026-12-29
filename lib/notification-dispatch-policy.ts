export function notificationClaimed(row: unknown, error: unknown, expectedId: string): boolean {
  if (error !== null || !row || typeof row !== "object" || Array.isArray(row)) return false;
  return "id" in row && row.id === expectedId;
}

export function emailPreferenceDecision(value: unknown, recipientId: string, priority: unknown): "enabled" | "disabled" | "unavailable" {
  if (!value || typeof value !== "object" || Array.isArray(value)) return "unavailable";
  const preference = value as Record<string, unknown>;
  if (preference.profile_id !== recipientId || typeof preference.email_enabled !== "boolean" || typeof preference.urgent_email_enabled !== "boolean") return "unavailable";
  if (!preference.email_enabled) return "disabled";
  if (priority === "urgent" && !preference.urgent_email_enabled) return "disabled";
  return "enabled";
}
