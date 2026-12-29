import test from "node:test";
import assert from "node:assert/strict";
import { MAX_CLIENT_ORGANIZATION_SCOPE, normalizeActiveClientOrganizationIds } from "../lib/portal-organization-scope.ts";

const orgA = "00000000-0000-4000-8000-000000001100";
const orgB = "00000000-0000-4000-8000-000000001101";

test("client organization scope is unique and includes only active memberships", () => {
  assert.deepEqual(normalizeActiveClientOrganizationIds(
    [{ organization_id: orgA }, { organization_id: orgA }, { organization_id: orgB }],
    [{ id: orgB }],
  ), [orgB]);
});

test("malformed memberships and active organizations outside membership fail closed", () => {
  assert.throws(() => normalizeActiveClientOrganizationIds([{ organization_id: "bad" }], []));
  assert.throws(() => normalizeActiveClientOrganizationIds([{ organization_id: orgA }], [{ id: orgB }]));
  assert.throws(() => normalizeActiveClientOrganizationIds([], [{ id: "bad" }]));
});

test("organization scopes over the supported cap are rejected before becoming query filters", () => {
  const rows = Array.from({ length: MAX_CLIENT_ORGANIZATION_SCOPE + 1 }, (_, index) => ({ organization_id: `00000000-0000-4000-8000-${String(index + 2000).padStart(12, "0")}` }));
  assert.throws(() => normalizeActiveClientOrganizationIds(rows, []));
  assert.equal(MAX_CLIENT_ORGANIZATION_SCOPE, 100);
});
