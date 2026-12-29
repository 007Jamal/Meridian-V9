export const MAX_NOTIFICATION_DISPATCH_REQUEST_BYTES = 1024;
export const DEFAULT_NOTIFICATION_DISPATCH_LIMIT = 25;
export const MAX_NOTIFICATION_DISPATCH_LIMIT = 100;

export function parseNotificationDispatchLimit(value: unknown): number | null {
  if (!value || typeof value !== "object" || Array.isArray(value)) return null;
  const body = value as Record<string, unknown>;
  if (!Object.hasOwn(body, "limit")) return DEFAULT_NOTIFICATION_DISPATCH_LIMIT;
  const limit = body.limit;
  return typeof limit === "number" && Number.isSafeInteger(limit) && limit >= 1 && limit <= MAX_NOTIFICATION_DISPATCH_LIMIT
    ? limit
    : null;
}
