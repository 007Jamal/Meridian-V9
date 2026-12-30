import test from "node:test";
import assert from "node:assert/strict";
import { adminRefundDecisionReviewMarkdown } from "../lib/admin-refund-decision-preparation-policy.ts";

const context = {
  recordId: "00000000-0000-4000-8000-000000000883",
  paymentId: "00000000-0000-4000-8000-000000000881",
  amountLabel: "NGN 2,500.00",
  status: "pending_approval",
  requestedAt: "2026-05-10",
  recommendation: "approve",
  rationale: "Check the original settlement.\n\nConfirm the remaining balance.",
};

test("refund recommendation review copy carries exact context and does not claim a decision or payment", () => {
  const markdown = adminRefundDecisionReviewMarkdown(context);
  assert.match(markdown, /Status: local preparation only/);
  assert.match(markdown, /not a recorded decision, provider instruction, refund confirmation/);
  assert.match(markdown, /Refund record: 00000000-0000-4000-8000-000000000883/);
  assert.match(markdown, /Payment record: 00000000-0000-4000-8000-000000000881/);
  assert.match(markdown, /Requested amount: NGN 2,500\.00/);
  assert.match(markdown, /Recommend approval for separate processing review/);
  assert.match(markdown, /> Check the original settlement\.\n> ?\n> Confirm the remaining balance\./);
  assert.match(markdown, /Verify the original settled payment and current refundable balance/);
  assert.match(markdown, /independent authorization and separation of duties/);
  assert.match(markdown, /verify its result/);
});

test("decline review copy retains its separate recommendation label", () => {
  const markdown = adminRefundDecisionReviewMarkdown({ ...context, recommendation: "decline" });
  assert.match(markdown, /## Recommendation\n\nRecommend decline/);
  assert.doesNotMatch(markdown, /Recommend approval/);
});
