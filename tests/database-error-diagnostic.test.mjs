import test from "node:test";
import assert from "node:assert/strict";
import { classifyDatabaseError } from "../scripts/database-error-diagnostic.mjs";

test("database diagnostics identify privilege targets without retaining error text", () => {
  for (const object_type of ["table", "schema", "sequence", "function"]) {
    assert.deepEqual(classifyDatabaseError(`permission denied for ${object_type} profile_fixture`), {
      kind: "object_privilege_denied", object_type, object_name: "profile_fixture",
    });
  }
  assert.equal(classifyDatabaseError('permission denied for table "profiles"').object_name, "profiles");
  assert.equal(classifyDatabaseError("permission denied for function profile_fixture()").object_name, "profile_fixture");
});

test("database diagnostics distinguish known profile guards and row policies", () => {
  assert.deepEqual(classifyDatabaseError('new row violates row-level security policy for table "profiles"'), { kind: "profile_rls_check_denied" });
  assert.deepEqual(classifyDatabaseError("Protected account fields require an authorized administrative operation."), { kind: "profile_protected_field_denied" });
  assert.deepEqual(classifyDatabaseError("Account access is unavailable."), { kind: "profile_account_inactive" });
  assert.deepEqual(classifyDatabaseError("Profile update is not permitted."), { kind: "profile_actor_denied" });
});

test("unrecognized or sensitive provider errors are discarded", () => {
  for (const message of [null, {}, "customer email: example@example.invalid", "permission denied for table profiles\nsecret", "permission denied for table profiles with secret value", "permission denied for table " + "x".repeat(64)]) {
    assert.equal(classifyDatabaseError(message), null);
  }
});
