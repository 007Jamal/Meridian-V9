import test from "node:test";
import assert from "node:assert/strict";
import { adminOverviewCount } from "../lib/admin-overview-policy.ts";

test("Admin overview preserves a real zero count", () => {
  assert.deepEqual(adminOverviewCount("Projects", { count: 0, error: null }), { label: "Projects", count: 0 });
});

test("Admin overview marks failed and invalid counts unavailable", () => {
  assert.deepEqual(adminOverviewCount("Invoices", { count: 0, error: new Error("denied") }), { label: "Invoices", count: null });
  for (const count of [null, -1, 1.5, Number.MAX_SAFE_INTEGER + 1, "12"]) {
    assert.deepEqual(adminOverviewCount("People", { count, error: null }), { label: "People", count: null });
  }
});
