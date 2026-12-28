import test from "node:test";
import assert from "node:assert/strict";
import { prepareProjectPmCover } from "../lib/project-pm-cover-preparation-policy.ts";

const primary = "00000000-0000-4000-8000-000000000001";
const backup = "00000000-0000-4000-8000-000000000002";
const candidateIds = [primary, backup];

test("PM cover preparation permits a distinct swap using only current project references", () => {
  assert.deepEqual(prepareProjectPmCover({ candidateIds, primaryPmId: backup, backupPmId: primary, rationale: "Primary cover changes for the next planning period." }), {
    ok: true,
    draft: { primaryPmId: backup, backupPmId: primary, rationale: "Primary cover changes for the next planning period." },
  });
});

test("PM cover preparation permits an unassigned backup but rejects unknown or duplicate people", () => {
  assert.equal(prepareProjectPmCover({ candidateIds: [primary], primaryPmId: primary, backupPmId: null, rationale: "No backup reference is recorded today." }).ok, true);
  assert.equal(prepareProjectPmCover({ candidateIds, primaryPmId: primary, backupPmId: primary, rationale: "The same person cannot cover both roles." }).ok, false);
  assert.equal(prepareProjectPmCover({ candidateIds, primaryPmId: "00000000-0000-4000-8000-000000000003", backupPmId: backup, rationale: "Unknown person." }).ok, false);
  assert.equal(prepareProjectPmCover({ candidateIds: [primary, primary], primaryPmId: primary, backupPmId: null, rationale: "Duplicate project references." }).ok, false);
});

test("PM cover preparation requires a bounded rationale", () => {
  assert.equal(prepareProjectPmCover({ candidateIds, primaryPmId: primary, backupPmId: backup, rationale: "short" }).ok, false);
  assert.equal(prepareProjectPmCover({ candidateIds, primaryPmId: primary, backupPmId: backup, rationale: "x".repeat(601) }).ok, false);
});
