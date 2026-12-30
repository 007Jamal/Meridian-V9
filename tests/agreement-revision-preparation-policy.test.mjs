import test from "node:test";
import assert from "node:assert/strict";
import { reviewAgreementRevisionPreparation } from "../lib/agreement-revision-preparation-policy.ts";

const valid = { currentVersion: "1.0", proposedVersion: "1.1", clientChangeSummary: "Clarifies the revised delivery schedule.", reason: "Client requested a different launch sequence.", internalContext: "Confirm the related change request." };

test("agreement revision preparation requires a new labeled version and separated reasons", () => {
  assert.deepEqual(reviewAgreementRevisionPreparation(valid), { ok: true, draft: valid });
  assert.equal(reviewAgreementRevisionPreparation({ ...valid, proposedVersion: "1.0" }).ok, false);
  assert.equal(reviewAgreementRevisionPreparation({ ...valid, proposedVersion: "../1.1" }).ok, false);
  assert.equal(reviewAgreementRevisionPreparation({ ...valid, clientChangeSummary: "short" }).ok, false);
  assert.equal(reviewAgreementRevisionPreparation({ ...valid, reason: "" }).ok, false);
  assert.equal(reviewAgreementRevisionPreparation({ ...valid, internalContext: "x".repeat(2001) }).ok, false);
});

test("agreement revision preparation rejects malformed drafts without mutating the issued version", () => {
  assert.equal(reviewAgreementRevisionPreparation(null).ok, false);
  assert.equal(reviewAgreementRevisionPreparation({ ...valid, currentVersion: "" }).ok, false);
  assert.equal(valid.currentVersion, "1.0");
});
