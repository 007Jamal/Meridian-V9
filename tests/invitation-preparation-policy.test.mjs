import test from "node:test";
import assert from "node:assert/strict";
import { reviewInvitationDraft } from "../lib/invitation-preparation-policy.ts";

const reason = "Prepare portal access for the approved delivery engagement.";

test("invitation preparation normalizes email while preserving separate role and relationship", () => {
  assert.deepEqual(reviewInvitationDraft({ email: "  New.User@Example.com ", role: "staff", relationship: "contractor", reason }, "owner@example.com"), {
    ok: true,
    draft: { email: "new.user@example.com", role: "staff", relationship: "contractor", reason },
  });
  assert.equal(reviewInvitationDraft({ email: "client@example.invalid", role: "client", relationship: "client", reason }, "owner@example.com").ok, true);
  assert.equal(reviewInvitationDraft({ email: "admin@example.invalid", role: "admin", relationship: "employee", reason }, "owner@example.com").ok, true);
});

test("invitation preparation rejects the current account, invalid email and protected owner role", () => {
  assert.equal(reviewInvitationDraft({ email: "OWNER@example.com", role: "admin", relationship: "employee", reason }, "owner@example.com").ok, false);
  assert.equal(reviewInvitationDraft({ email: "not-an-email", role: "client", relationship: "client", reason }, null).ok, false);
  assert.equal(reviewInvitationDraft({ email: "new@example.invalid", role: "super_admin", relationship: "employee", reason }, null).ok, false);
});

test("invitation preparation rejects role and relationship mismatch or missing rationale", () => {
  for (const [role, relationship] of [["client", "employee"], ["staff", "client"], ["admin", "client"]]) {
    assert.equal(reviewInvitationDraft({ email: "new@example.invalid", role, relationship, reason }, null).ok, false);
  }
  assert.equal(reviewInvitationDraft({ email: "new@example.invalid", role: "staff", relationship: "employee", reason: "Too short" }, null).ok, false);
});
