import test from "node:test";
import assert from "node:assert/strict";
import { reviewProposalChangePreparation } from "../lib/proposal-change-preparation-policy.ts";

const valid = {
  clientRequestSummary: "Client asked to move the launch milestone by two weeks.",
  revisedScopeSummary: "The delivery schedule adds two weeks without changing the listed deliverables.",
  clientResponse: "We can review this schedule adjustment and will confirm the revised dates.",
  internalRationale: "Check availability with the assigned project lead before issuing terms.",
  nextAction: "Confirm schedule with the project lead.",
};

test("proposal change preparation validates and trims separated response details", () => {
  assert.deepEqual(reviewProposalChangePreparation(valid), { ok: true, draft: Object.fromEntries(Object.entries(valid).map(([key, value]) => [key, value.trim()])) });
  assert.equal(reviewProposalChangePreparation({ ...valid, clientRequestSummary: "short" }).ok, false);
  assert.equal(reviewProposalChangePreparation({ ...valid, revisedScopeSummary: "" }).ok, false);
  assert.equal(reviewProposalChangePreparation({ ...valid, clientResponse: "x".repeat(2001) }).ok, false);
  assert.equal(reviewProposalChangePreparation({ ...valid, internalRationale: 4 }).ok, false);
  assert.equal(reviewProposalChangePreparation({ ...valid, nextAction: "no" }).ok, false);
});

test("proposal change preparation rejects malformed input without implying a transition", () => {
  assert.equal(reviewProposalChangePreparation(null).ok, false);
  assert.equal(reviewProposalChangePreparation([]).ok, false);
  assert.equal(valid.nextAction, "Confirm schedule with the project lead.");
});
