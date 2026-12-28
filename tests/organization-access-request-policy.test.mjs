import test from "node:test";
import assert from "node:assert/strict";
import { prepareOrganizationAccessRequest } from "../lib/organization-access-request-policy.ts";

const reason = "Please review this organization access change with the authorized contacts.";

test("membership review requests normalize the account email and reason without granting access", () => {
  assert.deepEqual(prepareOrganizationAccessRequest({ kind: "invite_member", targetEmail: " New.Member@Example.invalid ", reason: ` ${reason} ` }), {
    ok: true,
    draft: { kind: "invite_member", targetEmail: "new.member@example.invalid", reason },
  });
  assert.deepEqual(prepareOrganizationAccessRequest({ kind: "remove_member", targetEmail: "member@example.invalid", reason }), {
    ok: true,
    draft: { kind: "remove_member", targetEmail: "member@example.invalid", reason },
  });
});

test("organization detail review has no member email or membership effect", () => {
  assert.deepEqual(prepareOrganizationAccessRequest({ kind: "correct_organization", targetEmail: "", reason }), {
    ok: true,
    draft: { kind: "correct_organization", targetEmail: null, reason },
  });
  assert.equal(prepareOrganizationAccessRequest({ kind: "correct_organization", targetEmail: "member@example.invalid", reason }).ok, false);
});

test("organization access request rejects invalid types, emails and explanations", () => {
  for (const input of [
    { kind: "promote_to_owner", targetEmail: "member@example.invalid", reason },
    { kind: "invite_member", targetEmail: "broken", reason },
    { kind: "remove_member", targetEmail: "member@example.invalid", reason: "   " },
    { kind: "invite_member", targetEmail: "member@example.invalid", reason: "x".repeat(1001) },
    { kind: "invite_member", targetEmail: "x".repeat(250) + "@example.invalid", reason },
  ]) assert.equal(prepareOrganizationAccessRequest(input).ok, false);
});
