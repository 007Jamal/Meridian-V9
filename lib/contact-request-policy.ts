export const CONTACT_FIELD_LIMITS = {
  name: 120,
  email: 254,
  business: 160,
  what: 120,
  budget: 120,
  timeline: 120,
  more: 5000,
  hear: 160,
  turnstileToken: 4096,
} as const;

export type ContactFields = {
  name: string;
  email: string;
  business: string;
  what: string;
  budget: string;
  timeline: string;
  more: string;
  hear: string;
  turnstileToken: string;
};

export function parseContactFields(body: Record<string, unknown>): ContactFields | null {
  const parsed = {} as ContactFields;
  for (const [field, max] of Object.entries(CONTACT_FIELD_LIMITS) as [keyof ContactFields, number][]) {
    const value = body[field];
    if (value === undefined || value === null) {
      parsed[field] = "";
      continue;
    }
    if (typeof value !== "string" || value.length > max) return null;
    parsed[field] = value.trim();
  }
  return parsed;
}
