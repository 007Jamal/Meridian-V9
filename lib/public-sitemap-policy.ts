const safeSlug = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

function validDate(value: unknown): Date | undefined {
  if (typeof value !== "string" || !value) return undefined;
  const time = Date.parse(value);
  return Number.isFinite(time) ? new Date(time) : undefined;
}

export type PublishedSitemapItem = { slug: string; lastModified?: Date };

export function publishedSitemapItems(value: unknown): PublishedSitemapItem[] {
  if (!Array.isArray(value)) return [];
  const items = new Map<string, PublishedSitemapItem>();
  for (const candidate of value.slice(0, 5000)) {
    if (!candidate || typeof candidate !== "object" || Array.isArray(candidate)) continue;
    const row = candidate as Record<string, unknown>;
    if (typeof row.slug !== "string" || !safeSlug.test(row.slug)) continue;
    const lastModified = validDate(row.updated_at) ?? validDate(row.published_at);
    const previous = items.get(row.slug);
    if (!previous || (lastModified && (!previous.lastModified || lastModified > previous.lastModified))) {
      items.set(row.slug, { slug: row.slug, ...(lastModified ? { lastModified } : {}) });
    }
  }
  return [...items.values()].sort((a, b) => a.slug.localeCompare(b.slug));
}
