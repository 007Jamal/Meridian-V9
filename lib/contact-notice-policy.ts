export function hasDraftNoticeAcknowledgement(value: unknown): boolean {
  return !!value && typeof value === "object" && !Array.isArray(value) && (value as Record<string, unknown>).draftNoticeAcknowledged === true;
}
