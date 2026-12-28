export const deploymentRoutes = [
  { name: "home", path: "/", marker: "We turn ideas into working solutions" },
  { name: "services", path: "/services", marker: "Everything we build" },
  { name: "about", path: "/about", marker: "Closing the gap between an idea" },
  { name: "portfolio", path: "/portfolio", marker: "A look at what", sharedMaxAge: 300 },
  { name: "blog", path: "/blog", marker: "Notes on building", sharedMaxAge: 300 },
  { name: "faq", path: "/faq", marker: "Frequently asked questions" },
  { name: "contact", path: "/contact", marker: "Tell us about your" },
  { name: "privacy", path: "/privacy", marker: "Publication pending" },
  { name: "terms", path: "/terms", marker: "Publication pending" },
  { name: "robots", path: "/robots.txt", marker: "User-Agent:" },
  { name: "sitemap", path: "/sitemap.xml", marker: "<urlset" },
];

function normalizedBase(value) {
  try {
    const url = new URL(value);
    if (!["http:", "https:"].includes(url.protocol) || url.username || url.password || url.pathname !== "/" || url.search || url.hash) return null;
    return url.origin;
  } catch {
    return null;
  }
}

function validateHtml(route, body) {
  const issues = [];
  const canonical = body.match(/<link\s+rel="canonical"\s+href="([^"]+)"/i)?.[1];
  if (!canonical) issues.push("canonical link missing");
  else {
    try {
      const url = new URL(canonical);
      if (url.hostname !== "www.meridiansolutions.agency" || url.pathname !== route.path) issues.push(`canonical path/origin mismatch: ${url.origin}${url.pathname}`);
    } catch {
      issues.push("canonical URL invalid");
    }
  }
  const robots = body.match(/<meta\s+name="robots"\s+content="([^"]+)"/i)?.[1]?.toLowerCase();
  if (!robots || !robots.includes("index") || !robots.includes("follow") || robots.includes("noindex") || robots.includes("nofollow")) issues.push("public robots metadata is missing or blocks indexing");
  return issues;
}

export async function verifyDeployment(baseUrl, fetchImpl = fetch, log = console.log) {
  const base = normalizedBase(baseUrl);
  if (!base) {
    log("FAIL deployment URL | expected an absolute HTTP(S) origin without credentials, path, query or fragment");
    return { ok: false, failures: 1 };
  }

  let failures = 0;
  for (const route of deploymentRoutes) {
    try {
      const response = await fetchImpl(`${base}${route.path}`, { redirect: "manual", signal: AbortSignal.timeout(10_000) });
      const contentType = response.headers.get("content-type") || "";
      const cacheControl = response.headers.get("cache-control") || "";
      const body = await response.text();
      const issues = [];
      if (response.status !== 200) issues.push(`expected 200, received ${response.status}${response.headers.get("location") ? ` (${response.headers.get("location")})` : ""}`);
      const expectedType = route.path === "/robots.txt" ? "text/plain" : route.path === "/sitemap.xml" ? "xml" : "text/html";
      if (!contentType.toLowerCase().includes(expectedType)) issues.push(`expected ${expectedType} content type, received ${contentType || "none"}`);
      if (!cacheControl) issues.push("cache-control header missing");
      if (route.sharedMaxAge && !new RegExp(`(?:^|[,\\s])s-maxage=${route.sharedMaxAge}(?:[,\\s]|$)`, "i").test(cacheControl)) issues.push(`expected shared cache s-maxage=${route.sharedMaxAge}, received ${cacheControl || "none"}`);
      if (!body.trim()) issues.push("response body empty");
      if (!body.includes(route.marker)) issues.push(`expected content marker missing: ${route.marker}`);
      if (expectedType === "text/html") issues.push(...validateHtml(route, body));
      if (route.path === "/robots.txt" && !body.includes("Sitemap:")) issues.push("sitemap declaration missing");
      if (route.path === "/sitemap.xml" && !body.includes("https://www.meridiansolutions.agency/faq")) issues.push("canonical FAQ sitemap entry missing");

      const ok = issues.length === 0;
      if (!ok) failures += 1;
      const robots = response.headers.get("x-robots-tag") || "";
      log(`${ok ? "PASS" : "FAIL"} ${route.name.padEnd(10)} ${response.status} ${route.path}${cacheControl ? ` | cache=${cacheControl}` : ""}${robots ? ` | robots=${robots}` : ""}${contentType ? ` | type=${contentType.split(";")[0]}` : ""}${issues.length ? ` | ${issues.join("; ")}` : ""}`);
    } catch (error) {
      failures += 1;
      log(`FAIL ${route.name.padEnd(10)} ${route.path} | ${error instanceof Error ? error.message : String(error)}`);
    }
  }
  if (failures === 0) log("Deployment smoke checks passed.");
  return { ok: failures === 0, failures };
}
