import test from "node:test";
import assert from "node:assert/strict";
import { adminReferralRecord } from "../lib/admin-referral-policy.ts";

const id = "00000000-0000-4000-8000-000000000001";

test("Admin referral projection omits referrer and referred-project identities plus amounts", () => {
  const result = adminReferralRecord({ id, referrer_id: id, referred_project_id: "PROJECT-PRIVATE", amount: "9007199254740993.01", status: "paid", created_at: "2026-02-01T00:00:00Z", paid_at: "2026-02-03T00:00:00Z" });
  assert.deepEqual(result, { id, status: "paid", createdAt: "2026-02-01T00:00:00Z", paidAt: "2026-02-03T00:00:00Z" });
  assert.equal("referrerId" in result, false);
  assert.equal("amount" in result, false);
  assert.equal("referredProjectId" in result, false);
});

test("malformed record identities, dates and oversized statuses fail closed", () => {
  assert.throws(() => adminReferralRecord({ id: "foreign", status: "pending", created_at: "2026-02-01T00:00:00Z" }));
  assert.deepEqual(adminReferralRecord({ id, status: " ", created_at: "2026-02-01T00:00:00Z", paid_at: null }), { id, status: "Status not recorded", createdAt: "2026-02-01T00:00:00Z", paidAt: null });
  assert.throws(() => adminReferralRecord({ id, referrer_id: id, status: "paid", created_at: "invalid", paid_at: null }));
  assert.throws(() => adminReferralRecord({ id, referrer_id: id, status: "paid", created_at: "2026-02-01T00:00:00Z", paid_at: "invalid" }));
  assert.throws(() => adminReferralRecord({ id, referrer_id: id, status: "s".repeat(81), created_at: "2026-02-01T00:00:00Z", paid_at: null }));
});
