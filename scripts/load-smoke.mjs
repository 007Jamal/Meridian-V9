import { performance } from "node:perf_hooks";

const origin = process.env.MERIDIAN_LOAD_ORIGIN ?? "http://127.0.0.1:3102";
const requestCount = Number(process.env.MERIDIAN_LOAD_REQUESTS ?? 80);
const concurrency = Number(process.env.MERIDIAN_LOAD_CONCURRENCY ?? 4);
const routes = ["/", "/about", "/services", "/portfolio"];
let parsedOrigin;
try { parsedOrigin = new URL(origin); } catch { throw new Error("MERIDIAN_LOAD_ORIGIN must be a valid loopback URL."); }
if (!new Set(["127.0.0.1", "::1", "localhost"]).has(parsedOrigin.hostname) || !["http:", "https:"].includes(parsedOrigin.protocol) || parsedOrigin.username || parsedOrigin.password || parsedOrigin.search || parsedOrigin.hash) {
  throw new Error("This smoke benchmark only permits a local loopback origin.");
}
if (!Number.isSafeInteger(requestCount) || requestCount < 1 || requestCount > 500) throw new Error("MERIDIAN_LOAD_REQUESTS must be an integer from 1 to 500.");
if (!Number.isSafeInteger(concurrency) || concurrency < 1 || concurrency > 10) throw new Error("MERIDIAN_LOAD_CONCURRENCY must be an integer from 1 to 10.");

const results = [];
let next = 0;
async function worker() {
  while (true) {
    const index = next++;
    if (index >= requestCount) return;
    const path = routes[index % routes.length];
    const started = performance.now();
    try {
      const response = await fetch(new URL(path, parsedOrigin), { method: "GET", redirect: "manual", cache: "no-store" });
      const bytes = await response.arrayBuffer();
      results.push({ path, status: response.status, duration: performance.now() - started, bytes: bytes.byteLength });
    } catch {
      results.push({ path, status: 0, duration: performance.now() - started, bytes: 0 });
    }
  }
}

const started = performance.now();
await Promise.all(Array.from({ length: Math.min(concurrency, requestCount) }, worker));
const elapsedMs = performance.now() - started;
const percentile = (values, p) => values.length ? values[Math.min(values.length - 1, Math.ceil(values.length * p) - 1)] : 0;
const failed = results.filter(result => result.status !== 200);
console.log(JSON.stringify({
  mode: "local public-route GET smoke only; not a staging, database, provider, or production load test",
  origin: parsedOrigin.origin,
  requests: requestCount,
  concurrency,
  elapsedMs: Math.round(elapsedMs),
  requestsPerSecond: Number((results.length / (elapsedMs / 1000)).toFixed(2)),
  failures: failed.length,
  routes: Object.fromEntries(routes.map(path => {
    const values = results.filter(result => result.path === path).sort((a, b) => a.duration - b.duration);
    return [path, {
      requests: values.length,
      p50Ms: Math.round(percentile(values.map(value => value.duration), 0.5)),
      p95Ms: Math.round(percentile(values.map(value => value.duration), 0.95)),
      bytesAverage: Math.round(values.reduce((sum, value) => sum + value.bytes, 0) / Math.max(values.length, 1)),
      statuses: Object.fromEntries([...new Set(values.map(value => value.status))].map(status => [status, values.filter(value => value.status === status).length])),
    }];
  })),
}, null, 2));
if (failed.length) process.exitCode = 1;
