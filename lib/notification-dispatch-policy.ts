export function notificationClaimed(row: unknown, error: unknown, expectedId: string): boolean {
  if (error !== null || !row || typeof row !== "object" || Array.isArray(row)) return false;
  return "id" in row && row.id === expectedId;
}
