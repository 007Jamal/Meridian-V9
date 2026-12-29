import test from "node:test";
import assert from "node:assert/strict";
import { absoluteUrl, createPageMetadata, protectedMetadata, SITE_URL } from "../lib/seo.ts";

test("absolute SEO URLs stay on the canonical Meridian origin", () => {
  assert.equal(absoluteUrl("/contact"), `${SITE_URL}/contact`);
  assert.equal(absoluteUrl("https://www.meridiansolutions.agency/about"), `${SITE_URL}/about`);
  assert.throws(() => absoluteUrl("//attacker.example/landing"), /Meridian site origin/);
  assert.throws(() => absoluteUrl("https://attacker.example/landing"), /Meridian site origin/);
  assert.throws(() => absoluteUrl("\\\\attacker.example\\landing"), /Meridian site origin/);
});

test("public metadata sets a canonical URL and indexable social summaries", () => {
  const metadata = createPageMetadata("/contact");
  assert.equal(metadata.alternates.canonical, "/contact");
  assert.equal(metadata.robots.index, true);
  assert.equal(metadata.robots.follow, true);
  assert.equal(metadata.openGraph.url, `${SITE_URL}/contact`);
  assert.equal(typeof metadata.description, "string");
});

test("public AI assistance metadata uses a canonical, indexable route", () => {
  const metadata = createPageMetadata("/assistant");
  assert.equal(metadata.alternates.canonical, "/assistant");
  assert.equal(metadata.robots.index, true);
  assert.equal(metadata.openGraph.url, `${SITE_URL}/assistant`);
  assert.match(metadata.description, /contact the team/i);
});

test("unapproved Terms and Privacy notices stay reachable but are not indexable", () => {
  for (const path of ["/terms", "/privacy"]) {
    const metadata = createPageMetadata(path, { robots: { index: false, follow: true } });
    assert.equal(metadata.alternates.canonical, path);
    assert.equal(metadata.robots.index, false);
    assert.equal(metadata.robots.follow, true);
  }
});

test("protected route metadata keeps pages out of search indexes", () => {
  assert.deepEqual(protectedMetadata.robots, { index: false, follow: false });
});
