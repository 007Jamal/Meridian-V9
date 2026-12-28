import test from "node:test";
import assert from "node:assert/strict";
import { prepareGrantRevocation } from "../lib/permission-grant-revocation-preparation.ts";

test("grant revocation preparation requires eligibility and a bounded reason", () => {
  assert.equal(prepareGrantRevocation("A sufficient reason for a review.", false).ok, false);
  assert.equal(prepareGrantRevocation("too short", true).ok, false);
  assert.equal(prepareGrantRevocation("x".repeat(1001), true).ok, false);
  assert.deepEqual(prepareGrantRevocation("  Remove access after the assignment ended.  ", true), {
    ok: true,
    draft: { reason: "Remove access after the assignment ended." },
  });
});
