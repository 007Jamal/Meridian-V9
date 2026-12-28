import test from "node:test";
import assert from "node:assert/strict";
import { reviewReferralProgramDraft } from "../lib/referral-program-preparation-policy.ts";

const complete = { qualifyingEvent: "Owner supplied qualifying event details.", attribution: "Owner supplied attribution and window details.", rewardAndCurrency: "Owner supplied reward and currency terms.", payout: "Owner supplied payout timing details.", exclusions: "Owner supplied exclusions and abuse controls.", terms: "Owner supplied participant terms and effective date." };

test("referral program draft requires all business decisions and preserves reviewed text", () => {
  assert.equal(reviewReferralProgramDraft({ ...complete, rewardAndCurrency: "" }).ok, false);
  const result = reviewReferralProgramDraft(complete);
  assert.equal(result.ok, true);
  if (result.ok) assert.deepEqual(result.draft, Object.fromEntries(Object.entries(complete).map(([key, value]) => [key, value.trim()])));
});

test("referral program draft rejects short or oversized terms", () => {
  assert.equal(reviewReferralProgramDraft({ ...complete, payout: "later" }).ok, false);
  assert.equal(reviewReferralProgramDraft({ ...complete, exclusions: "x".repeat(2001) }).ok, false);
});
