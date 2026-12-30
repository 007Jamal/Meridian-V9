export const cookiePreferenceSchemaVersion = 1;

export type CookiePreferences = {
  schemaVersion: typeof cookiePreferenceSchemaVersion;
  essential: true;
  analytics: boolean;
  updatedAt: string;
};

export function cookiePreferencesRecord(value: unknown): CookiePreferences | null {
  if (!value || typeof value !== "object" || Array.isArray(value)) return null;
  const row = value as Record<string, unknown>;
  if (row.schemaVersion !== cookiePreferenceSchemaVersion || row.essential !== true || typeof row.analytics !== "boolean" || typeof row.updatedAt !== "string" || !Number.isFinite(Date.parse(row.updatedAt))) return null;
  return { schemaVersion: cookiePreferenceSchemaVersion, essential: true, analytics: row.analytics, updatedAt: row.updatedAt };
}

export function parseCookiePreferences(value: unknown): CookiePreferences | null {
  if (typeof value !== "string") return null;
  try { return cookiePreferencesRecord(JSON.parse(value)); } catch { return null; }
}

export function makeCookiePreferences(analytics: boolean, now = new Date()): CookiePreferences {
  if (typeof analytics !== "boolean" || !Number.isFinite(now.getTime())) throw new Error("Cookie preference unavailable");
  return { schemaVersion: cookiePreferenceSchemaVersion, essential: true, analytics, updatedAt: now.toISOString() };
}
