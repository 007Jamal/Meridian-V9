const baseUrl = (process.argv[2] || process.env.DEPLOYMENT_URL || "").replace(/\/$/, "");

if (!baseUrl) {
  console.error("Usage: node scripts/verify-deployment.mjs https://your-domain.example");
  process.exit(1);
}

const checks = [
  ["home", "/"],
  ["services", "/services"],
  ["about", "/about"],
  ["portfolio", "/portfolio"],
  ["blog", "/blog"],
  ["contact", "/contact"],
  ["robots", "/robots.txt"],
  ["sitemap", "/sitemap.xml"],
];

let failed = false;
for (const [name, path] of checks) {
  const url = `${baseUrl}${path}`;
  try {
    const response = await fetch(url, { redirect: "manual", signal: AbortSignal.timeout(10000) });
    const contentType = response.headers.get("content-type") || "";
    const cacheControl = response.headers.get("cache-control") || "";
    const robots = response.headers.get("x-robots-tag") || "";
    const ok = response.status >= 200 && response.status < 400;
    console.log(`${ok ? "PASS" : "FAIL"} ${name.padEnd(10)} ${response.status} ${path}${cacheControl ? ` | cache=${cacheControl}` : ""}${robots ? ` | robots=${robots}` : ""}${contentType ? ` | type=${contentType.split(";")[0]}` : ""}`);
    if (!ok) failed = true;
  } catch (error) {
    failed = true;
    console.log(`FAIL ${name.padEnd(10)} ${path} | ${error instanceof Error ? error.message : String(error)}`);
  }
}

if (failed) process.exit(1);
console.log("Deployment smoke checks passed.");
