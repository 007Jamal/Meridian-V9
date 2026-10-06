export function jsonObject(value: unknown): Record<string, unknown> | null {
  if (!value || typeof value !== "object" || Array.isArray(value)) return null;
  return value as Record<string, unknown>;
}

export function cleanWritePayload(value: unknown, blocked: string[] = []) {
  const object = jsonObject(value);
  if (!object) return null;
  const result = { ...object };
  for (const key of ["id", "created_at", "updated_at", ...blocked]) delete result[key];
  return result;
}

export function boundedInt(value: string | null, fallback: number, min: number, max: number) {
  const parsed = Number(value);
  return Number.isFinite(parsed) ? Math.min(Math.max(Math.trunc(parsed), min), max) : fallback;
}
