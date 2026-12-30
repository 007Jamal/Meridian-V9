import test from "node:test";
import assert from "node:assert/strict";
import { prepareRecoveryPlan, recoveryCheckpoints } from "../lib/recovery-preparation-policy.ts";

test("recovery plan trims scope and retains only selected approved checkpoints", () => {
  assert.deepEqual(prepareRecoveryPlan({ service: "  Client portal  ", scope: "  Isolated rehearsal  ", checkpoints: [recoveryCheckpoints[2], recoveryCheckpoints[3]] }), {
    ok: true,
    draft: { service: "Client portal", scope: "Isolated rehearsal", checkpoints: [recoveryCheckpoints[2], recoveryCheckpoints[3]] },
  });
});

test("recovery plan rejects blank and oversized service or scope", () => {
  assert.equal(prepareRecoveryPlan({ service: "   ", scope: "", checkpoints: [recoveryCheckpoints[0]] }).ok, false);
  assert.equal(prepareRecoveryPlan({ service: "x".repeat(121), scope: "", checkpoints: [recoveryCheckpoints[0]] }).ok, false);
  assert.equal(prepareRecoveryPlan({ service: "Portal", scope: "x".repeat(241), checkpoints: [recoveryCheckpoints[0]] }).ok, false);
  assert.equal(prepareRecoveryPlan({ service: 7, scope: "", checkpoints: [recoveryCheckpoints[0]] }).ok, false);
});

test("recovery plan requires unique nonempty approved checkpoint selections", () => {
  assert.match(prepareRecoveryPlan({ service: "Portal", scope: "", checkpoints: [] }).error, /at least one/);
  assert.match(prepareRecoveryPlan({ service: "Portal", scope: "", checkpoints: [recoveryCheckpoints[0], recoveryCheckpoints[0]] }).error, /duplicate/);
  assert.match(prepareRecoveryPlan({ service: "Portal", scope: "", checkpoints: ["Run production restore"] }).error, /approved list/);
});
