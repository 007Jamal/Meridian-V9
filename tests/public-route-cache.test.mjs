import test from "node:test";
import assert from "node:assert/strict";
import { isPublicListPath, publicListCacheControl } from "../lib/public-route-cache.ts";

test("only first-page public Blog and Portfolio responses use the shared cache", () => {
  const policy = "public, s-maxage=300, stale-while-revalidate=60";
  for (const path of ["/blog", "/portfolio"]) {
    assert.equal(isPublicListPath(path), true);
    assert.equal(publicListCacheControl(path, ""), policy);
    assert.equal(publicListCacheControl(path, "?page=2"), null);
    assert.equal(publicListCacheControl(path, "?utm_source=preview"), null);
  }
  assert.equal(isPublicListPath("/blog/post-slug"), false);
  assert.equal(publicListCacheControl("/blog/post-slug", ""), null);
  assert.equal(publicListCacheControl("/portal", ""), null);
});
