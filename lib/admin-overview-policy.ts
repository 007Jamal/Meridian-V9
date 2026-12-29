export type AdminOverviewCount = { label: string; count: number | null };

export const ADMIN_OVERVIEW_TABLES = [
  { table: "projects", label: "Projects" },
  { table: "profiles", label: "People" },
  { table: "inquiries", label: "Open enquiries" },
  { table: "invoices", label: "Invoices" },
  { table: "support_cases", label: "Support cases" },
  { table: "permission_requests", label: "Permission requests" },
] as const;

const allowedOverviewLabels = new Set<string>(ADMIN_OVERVIEW_TABLES.map(item => item.label));

export function adminOverviewCount(label: string, result: { count: unknown; error: unknown }): AdminOverviewCount {
  if (result.error !== null && result.error !== undefined) return { label, count: null };
  return {
    label,
    count: Number.isSafeInteger(result.count) && Number(result.count) >= 0 ? Number(result.count) : null,
  };
}

export function parseAdminOverviewCounts(value: unknown): AdminOverviewCount[] | null {
  if (!Array.isArray(value) || value.length !== ADMIN_OVERVIEW_TABLES.length) return null;
  const byLabel = new Map<string, number | null>();
  for (const item of value) {
    if (!item || typeof item !== "object" || Array.isArray(item)) return null;
    const record = item as Record<string, unknown>;
    if (typeof record.label !== "string" || !allowedOverviewLabels.has(record.label) || byLabel.has(record.label)) return null;
    if (record.count !== null && (!Number.isSafeInteger(record.count) || Number(record.count) < 0)) return null;
    byLabel.set(record.label, record.count as number | null);
  }
  if (byLabel.size !== ADMIN_OVERVIEW_TABLES.length) return null;
  return ADMIN_OVERVIEW_TABLES.map(({ label }) => ({ label, count: byLabel.get(label)! }));
}
