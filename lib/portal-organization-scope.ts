export const MAX_CLIENT_ORGANIZATION_SCOPE = 100;
const isUuid = (value: unknown): value is string => typeof value === "string" && /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(value);

function records(value: unknown): Record<string, unknown>[] {
  if (!Array.isArray(value) || value.length > MAX_CLIENT_ORGANIZATION_SCOPE) throw new Error("Organization access could not be verified.");
  return value.map(row => {
    if (!row || typeof row !== "object" || Array.isArray(row)) throw new Error("Organization access could not be verified.");
    return row as Record<string, unknown>;
  });
}

export function normalizeActiveClientOrganizationIds(membershipRows: unknown, activeOrganizationRows: unknown): string[] {
  const memberships = records(membershipRows);
  const activeOrganizations = records(activeOrganizationRows);
  const memberIds = new Set<string>();
  for (const row of memberships) {
    if (!isUuid(row.organization_id)) throw new Error("Organization access could not be verified.");
    memberIds.add(row.organization_id);
  }
  const activeIds = new Set<string>();
  for (const row of activeOrganizations) {
    if (!isUuid(row.id) || !memberIds.has(row.id)) throw new Error("Organization access could not be verified.");
    activeIds.add(row.id);
  }
  return [...activeIds];
}
