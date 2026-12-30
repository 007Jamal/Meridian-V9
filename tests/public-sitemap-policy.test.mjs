import test from "node:test";
import assert from "node:assert/strict";
import { publishedSitemapItems } from "../lib/public-sitemap-policy.ts";

test("published sitemap items validate slugs, deduplicate routes and use only valid content dates", () => {
  const items = publishedSitemapItems([
    { slug: "zeta", updated_at: "invalid", published_at: "2026-01-03T00:00:00.000Z" },
    { slug: "alpha", updated_at: "2026-01-02T00:00:00.000Z", published_at: "2025-01-01T00:00:00.000Z" },
    { slug: "alpha", updated_at: "2026-01-04T00:00:00.000Z" },
    { slug: "../admin", updated_at: "2026-01-01T00:00:00.000Z" },
    { slug: "two/segments" },
    { slug: "UPPER" },
    { slug: "no-date", updated_at: "bad", published_at: null },
    null,
  ]);
  assert.deepEqual(items.map(item => item.slug), ["alpha", "no-date", "zeta"]);
  assert.equal(items.find(item => item.slug === "alpha").lastModified.toISOString(), "2026-01-04T00:00:00.000Z");
  assert.equal(items.find(item => item.slug === "zeta").lastModified.toISOString(), "2026-01-03T00:00:00.000Z");
  assert.equal(Object.hasOwn(items.find(item => item.slug === "no-date"), "lastModified"), false);
});

test("published sitemap item reads fail closed and are bounded", () => {
  assert.deepEqual(publishedSitemapItems(null), []);
  const rows = Array.from({ length: 5001 }, (_, index) => ({ slug: `case-${String(index).padStart(4, "0")}` }));
  rows[5000] = { slug: "outside-bound" };
  assert.equal(publishedSitemapItems(rows).length, 5000);
  assert.equal(publishedSitemapItems(rows).some(item => item.slug === "outside-bound"), false);
});
