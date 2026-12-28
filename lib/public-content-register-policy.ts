type Row = Record<string, unknown>;
const uuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

function record(value: unknown): Row {
  if (!value || typeof value !== "object" || Array.isArray(value)) throw new Error("Public content record unavailable");
  return value as Row;
}

function validId(value: unknown) {
  if (typeof value !== "string" || !uuid.test(value)) throw new Error("Public content identity unavailable");
  return value;
}

function requiredText(value: unknown, max: number) {
  if (typeof value !== "string" || !value.trim() || value.length > max) throw new Error("Public content text unavailable");
  return value.trim();
}

function optionalText(value: unknown, max: number) {
  if (value == null) return null;
  if (typeof value !== "string" || value.length > max) throw new Error("Public content text unavailable");
  return value.trim() || null;
}

function optionalDate(value: unknown) {
  if (value == null) return null;
  if (typeof value !== "string" || !Number.isFinite(Date.parse(value))) throw new Error("Public content timestamp unavailable");
  return value;
}

export function teamProfileRegisterRow(value: unknown) {
  const row = record(value);
  if (typeof row.is_published !== "boolean") throw new Error("Team profile unavailable");
  return {
    id: validId(row.id),
    name: requiredText(row.name, 100),
    title: requiredText(row.title, 120),
    is_published: row.is_published,
  };
}

export function testimonialRegisterRow(value: unknown) {
  const row = record(value);
  return {
    id: validId(row.id),
    client_name: optionalText(row.client_name, 100),
    status: requiredText(row.status, 80),
    created_at: optionalDate(row.created_at),
  };
}
