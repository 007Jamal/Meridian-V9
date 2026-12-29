import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync, existsSync } from "node:fs";

const root = new URL("..", import.meta.url);
const readJson = file => JSON.parse(readFileSync(new URL(file, root), "utf8"));

test("Next.js deployment guidance matches the exact manifest and lockfile pin", () => {
  const manifest = readJson("package.json");
  const lock = readJson("package-lock.json");
  const version = manifest.dependencies.next;
  const readme = readFileSync(new URL("README.md", root), "utf8");
  assert.match(version, /^\d+\.\d+\.\d+$/);
  assert.equal(lock.packages["node_modules/next"].version, version);
  assert.ok(readme.includes(`pin Next.js ${version}`));
  assert.equal(readme.includes("upgrade-next-16-3.mjs"), false);
  assert.equal(existsSync(new URL("scripts/upgrade-next-16-3.mjs", root)), false);
});
