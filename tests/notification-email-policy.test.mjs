import test from "node:test";
import assert from "node:assert/strict";
import { safeNotificationEmailAction } from "../lib/portal-communication-policy.ts";

const projectId = "00000000-0000-4000-8000-000000000950";

test("email actions use the canonical origin and discard query strings", () => {
  assert.equal(
    safeNotificationEmailAction(`/portal/projects/${projectId}?next=https://attacker.invalid/#private`, "https://www.meridiansolutions.agency/"),
    `https://www.meridiansolutions.agency/portal/projects/${projectId}`,
  );
  assert.equal(safeNotificationEmailAction("/portal/profile/preferences", "https://www.meridiansolutions.agency/"), "https://www.meridiansolutions.agency/portal/profile/preferences");
});

test("external, script, admin and malformed notification actions are omitted from email", () => {
  for (const value of [
    "https://attacker.invalid/collect",
    "javascript:alert(1)",
    "//attacker.invalid/portal",
    "/admin/projects/00000000-0000-4000-8000-000000000001",
    `/portal/projects/not-a-uuid`,
    "/portal/../admin",
    "/portal\\admin",
    null,
  ]) assert.equal(safeNotificationEmailAction(value, "https://www.meridiansolutions.agency/"), null);
});

test("email links require a clean canonical HTTPS origin", () => {
  for (const origin of ["http://www.meridiansolutions.agency/", "https://user@www.meridiansolutions.agency/", "https://www.meridiansolutions.agency/portal", "not-a-url"]) {
    assert.equal(safeNotificationEmailAction("/portal", origin), null);
  }
});
