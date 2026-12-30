import test from "node:test";
import assert from "node:assert/strict";
import { adminOverviewCount, parseAdminOverviewCounts } from "../lib/admin-overview-policy.ts";

test("Admin overview preserves a real zero count", () => {
  assert.deepEqual(adminOverviewCount("Projects", { count: 0, error: null }), { label: "Projects", count: 0 });
});

test("Admin overview marks failed and invalid counts unavailable", () => {
  assert.deepEqual(adminOverviewCount("Invoices", { count: 0, error: new Error("denied") }), { label: "Invoices", count: null });
  for (const count of [null, -1, 1.5, Number.MAX_SAFE_INTEGER + 1, "12"]) {
    assert.deepEqual(adminOverviewCount("People", { count, error: null }), { label: "People", count: null });
  }
});

test("Admin overview response parser preserves its six known labels and safe counts", () => {
  const counts = [
    { label: "Permission requests", count: null }, { label: "Projects", count: 0 }, { label: "Invoices", count: 3 },
    { label: "People", count: 12 }, { label: "Support cases", count: 1 }, { label: "Open enquiries", count: 4 },
  ];
  assert.deepEqual(parseAdminOverviewCounts(counts)?.map(item => item.label), ["Projects", "People", "Open enquiries", "Invoices", "Support cases", "Permission requests"]);
  assert.equal(parseAdminOverviewCounts(counts)?.[0].count, 0);
});

test("Admin overview response parser rejects malformed, duplicate or unexpected count data", () => {
  assert.equal(parseAdminOverviewCounts(null), null);
  assert.equal(parseAdminOverviewCounts([{ label: "Unknown", count: 1 }]), null);
  assert.equal(parseAdminOverviewCounts([{ label: "Projects", count: -1 }]), null);
  assert.equal(parseAdminOverviewCounts([{ label: "Projects", count: 1 }, { label: "Projects", count: 2 }, ...Array.from({ length: 4 }, () => ({ label: "People", count: 1 }))]), null);
});
