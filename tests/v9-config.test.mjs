import { test } from "node:test";
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";

function config(mode) {
  const result = spawnSync(process.execPath, ["-e", "const c=require('./next.config.js'); c.headers().then(h=>process.stdout.write(JSON.stringify({headers:h,origins:c.allowedDevOrigins})))"], { env: { ...process.env, NODE_ENV: mode, CODEX_PREVIEW_HOST: "preview.example.invalid" }, encoding: "utf8" });
  assert.equal(result.status, 0, result.stderr);
  return JSON.parse(result.stdout);
}
test("production preserves strict CSP and private recovery-route headers", () => {
  const result = config("production");
  const global = result.headers.find(rule => rule.source === "/(.*)").headers;
  const csp = global.find(header => header.key === "Content-Security-Policy").value;
  assert.doesNotMatch(csp, /unsafe-eval/);
  assert.match(csp, /upgrade-insecure-requests/);
  assert.ok(global.some(header => header.key === "Strict-Transport-Security"));
  const recovery = result.headers.find(rule => rule.source === "/reset-password").headers;
  assert.ok(recovery.some(header => header.key === "Cache-Control" && header.value.includes("no-store")));
  assert.deepEqual(result.origins, ["preview.example.invalid"]);
});
test("development permits Next tooling without pinning HTTP to HTTPS", () => {
  const global = config("development").headers.find(rule => rule.source === "/(.*)").headers;
  const csp = global.find(header => header.key === "Content-Security-Policy").value;
  assert.match(csp, /unsafe-eval/);
  assert.doesNotMatch(csp, /upgrade-insecure-requests/);
  assert.equal(global.some(header => header.key === "Strict-Transport-Security"), false);
});
