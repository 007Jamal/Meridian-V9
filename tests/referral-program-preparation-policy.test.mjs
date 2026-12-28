import test from "node:test";
import assert from "node:assert/strict";
import { reviewReferralProgramDraft } from "../lib/referral-program-preparation-policy.ts";

const complete = {
  eligibility: "Owner supplied participant and customer eligibility.",
  qualifyingEvent: "Owner supplied settled payment qualification details.",
  attribution: "Owner supplied attribution and window details.",
  selfReferralAndDuplicates: "Owner supplied self-referral and duplicate rules.",
  rewardAndCurrency: "Owner supplied reward and currency terms.",
  refundsAndReversals: "Owner supplied refund and reversal terms.",
  payout: "Owner supplied payout threshold and timing.",
  disputesAndAbuse: "Owner supplied dispute and abuse review terms.",
  versionLabel: "v1.0",
  approvalRoute: "Finance owner and independent super administrator approval.",
  effectiveDate: "2026-08-01",
};

test("referral program draft requires all business decisions and preserves reviewed text", () => {
  assert.equal(reviewReferralProgramDraft({ ...complete, rewardAndCurrency: "" }).ok, false);
  const result = reviewReferralProgramDraft(complete);
  assert.equal(result.ok, true);
  if (result.ok) assert.deepEqual(result.draft, Object.fromEntries(Object.entries(complete).map(([key, value]) => [key, value.trim()])));
});

test("referral program draft rejects short or oversized terms", () => {
  assert.equal(reviewReferralProgramDraft({ ...complete, payout: "later" }).ok, false);
  assert.equal(reviewReferralProgramDraft({ ...complete, disputesAndAbuse: "x".repeat(2001) }).ok, false);
  assert.equal(reviewReferralProgramDraft({ ...complete, versionLabel: "draft version 1" }).ok, false);
  assert.equal(reviewReferralProgramDraft({ ...complete, approvalRoute: "same" }).ok, false);
  assert.equal(reviewReferralProgramDraft({ ...complete, effectiveDate: "2026-02-30" }).ok, false);
  assert.equal(reviewReferralProgramDraft({ ...complete, effectiveDate: "0000-00-00" }).ok, false);
});
