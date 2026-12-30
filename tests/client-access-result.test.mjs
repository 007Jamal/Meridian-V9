import { test } from "node:test";
import assert from "node:assert/strict";
import { assessClientAccess } from "../scripts/client-access-result.mjs";

function report() { return {
  fixtures: Array.from({ length: 2 }, () => ({ created: true, authenticated: true, active_client_profile: true, self_profile: { visible: true } })),
  writes: [
    { operation: "client_own_profile", http: 204, changed: true },
    { operation: "client_other_profile", http: 204, changed: false },
    { operation: "client_protected_fields", http: 403, code: "42501", changed: false },
  ],
  cross_client: [{ table: "profiles", positive_control: true, denied: true }, { table: "projects", verified: false }],
  cleanup: [{ removed: true, profile_removed: true }, { removed: true, profile_removed: true }],
}; }
test("successful profile checks remain a partial business-access verification", () => {
  assert.deepEqual(assessClientAccess(report()), { profile_update_verified: true, verification_status: "partial" });
});
test("a denied or ineffective own-profile write cannot be reported as verified", () => {
  for (const [http, changed] of [[403, false], [204, false], [500, false]]) {
    const value = report(); Object.assign(value.writes[0], { http, changed });
    assert.equal(assessClientAccess(value).verification_status, "failed");
    assert.equal(assessClientAccess(value).profile_update_verified, false);
  }
});
test("cross-client mutation and unauthorized account changes fail verification", () => {
  for (const index of [1, 2]) {
    const value = report(); value.writes[index].changed = true;
    assert.equal(assessClientAccess(value).verification_status, "failed");
  }
  const value = report(); value.cross_client[0].denied = false;
  assert.equal(assessClientAccess(value).verification_status, "failed");
});
test("expired authentication is not confused with protected-field enforcement", () => {
  const value = report(); value.writes[2].http = 401;
  assert.equal(assessClientAccess(value).profile_update_verified, false);
});
test("incomplete fixture cleanup or setup prevents a successful report", () => {
  for (const key of ["fixtures", "cleanup"]) {
    const value = report(); value[key].pop();
    assert.equal(assessClientAccess(value).verification_status, "failed");
  }
});

test("invoice smoke failures are not confused with a successful profile check",()=>{
  const value=report();value.invoice_gateway={available:true,smoke_verified:false};
  assert.equal(assessClientAccess(value).verification_status,"failed");
  value.invoice_gateway.smoke_verified=true;
  assert.equal(assessClientAccess(value).verification_status,"partial");
});
