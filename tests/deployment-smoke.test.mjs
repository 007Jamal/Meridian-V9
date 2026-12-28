import test from "node:test";
import assert from "node:assert/strict";
import { deploymentRoutes, verifyDeployment } from "../lib/deployment-smoke.mjs";

function responseFor(route, { status = 200, canonicalPath = route.path, robots = "index, follow", cache = "public, max-age=0, s-maxage=300", contentType } = {}) {
  const html = route.path !== "/robots.txt" && route.path !== "/sitemap.xml";
  const body = route.path === "/robots.txt"
    ? "User-Agent: *\nSitemap: https://www.meridiansolutions.agency/sitemap.xml"
    : route.path === "/sitemap.xml"
      ? "<urlset><url><loc>https://www.meridiansolutions.agency/faq</loc></url></urlset>"
      : `<html><head><link rel="canonical" href="https://www.meridiansolutions.agency${canonicalPath}"/><meta name="robots" content="${robots}"/></head><body>${route.marker}</body></html>`;
  return new Response(body, {
    status,
    headers: {
      "content-type": contentType ?? (route.path === "/robots.txt" ? "text/plain; charset=utf-8" : route.path === "/sitemap.xml" ? "application/xml; charset=utf-8" : "text/html; charset=utf-8"),
      ...(cache ? { "cache-control": cache } : {}),
      ...(status >= 300 && status < 400 ? { location: "/blog/" } : {}),
    },
  });
}

test("deployment verification requires exact public routes, content, canonical, robots and cache headers", async () => {
  const requests = [], output = [];
  const result = await verifyDeployment("https://preview.example", async (url, options) => {
    requests.push({ url, options });
    const route = deploymentRoutes.find(item => url.endsWith(item.path));
    assert.ok(route);
    return responseFor(route);
  }, line => output.push(line));

  assert.equal(result.ok, true);
  assert.equal(result.failures, 0);
  assert.equal(requests.length, deploymentRoutes.length);
  assert.ok(requests.every(request => request.options.redirect === "manual"));
  assert.ok(output.at(-1)?.includes("Deployment smoke checks passed."));
});

test("deployment verification fails on redirects and invalid public metadata or caching headers", async () => {
  const output = [];
  const result = await verifyDeployment("https://preview.example", async url => {
    const route = deploymentRoutes.find(item => url.endsWith(item.path));
    assert.ok(route);
    if (route.path === "/blog") return responseFor(route, { status: 308 });
    if (route.path === "/portfolio") return responseFor(route, { cache: "private, no-cache, no-store, max-age=0" });
    if (route.path === "/faq") return responseFor(route, { canonicalPath: "/about", robots: "noindex, nofollow" });
    if (route.path === "/contact") return responseFor(route, { cache: "" });
    return responseFor(route);
  }, line => output.push(line));

  assert.equal(result.ok, false);
  assert.equal(result.failures, 4);
  assert.ok(output.some(line => line.includes("expected 200, received 308")));
  assert.ok(output.some(line => line.includes("canonical path/origin mismatch")));
  assert.ok(output.some(line => line.includes("blocks indexing")));
  assert.ok(output.some(line => line.includes("cache-control header missing")));
  assert.ok(output.some(line => line.includes("expected shared cache s-maxage=300")));
});

test("deployment verification rejects non-origin input without making requests", async () => {
  let called = false;
  const output = [];
  const result = await verifyDeployment("https://example.invalid/path", async () => { called = true; }, line => output.push(line));
  assert.equal(result.ok, false);
  assert.equal(called, false);
  assert.match(output[0], /absolute HTTP\(S\) origin/);
});
