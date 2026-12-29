export type AdminOverviewCount = { label: string; count: number | null };

export function adminOverviewCount(label: string, result: { count: unknown; error: unknown }): AdminOverviewCount {
  if (result.error !== null && result.error !== undefined) return { label, count: null };
  return {
    label,
    count: Number.isSafeInteger(result.count) && Number(result.count) >= 0 ? Number(result.count) : null,
  };
}
