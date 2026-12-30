import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { parseProposalDraft, validDraftVersion } from "../lib/proposal-draft-policy.ts";

const owner = "00000000-0000-4000-8000-000000000001";
const fields = { title: "Client website", summary: "Summary", scope: "Scope", deliverables: ["Homepage"], exclusions: ["Hosting"], total_amount: "1234.5", currency: "NGN", expires_at: null };
const create = { ...fields, owner_kind: "client", owner_id: owner };

test("draft creation assigns exactly one recipient and preserves decimal precision", () => {
  const result = parseProposalDraft(create, "create");
  assert.equal(result.ok, true);
  assert.equal(result.payload.total_amount, "1234.50");
  assert.equal(result.payload.client_id, owner);
  assert.equal(result.payload.organization_id, null);
  const organization = parseProposalDraft({ ...create, owner_kind: "organization" }, "create");
  assert.equal(organization.payload.organization_id, owner);
  assert.equal(organization.payload.client_id, null);
  const schema = JSON.parse(readFileSync(new URL("../supabase/baseline/api-schema.json", import.meta.url), "utf8"));
  for (const name of Object.keys(result.payload)) assert.ok(Object.hasOwn(schema.tables.proposals.columns, name), name);
});

test("draft edits cannot change recipients, references or trusted workflow evidence", () => {
  for (const key of ["owner_id", "client_id", "organization_id", "proposal_number", "status", "created_by", "issued_at", "approved_by", "updated_at", "inquiry_id"]) {
    assert.equal(parseProposalDraft({ ...fields, [key]: owner }, "update").ok, false, key);
  }
  assert.equal(parseProposalDraft(fields, "update").ok, true);
});

test("draft creation accepts only a valid optional immutable source enquiry", () => {
  assert.equal(parseProposalDraft({ ...create, inquiry_id: owner }, "create").payload.inquiry_id, owner);
  for (const inquiry_id of ["", "not-an-id", [], 12]) assert.equal(parseProposalDraft({ ...create, inquiry_id }, "create").ok, false);
  assert.equal(parseProposalDraft({ ...create, inquiry_id: null }, "create").ok, true);
});

test("amount validation rejects rounding, negative values and unbounded values", () => {
  for (const value of [1.23, "1e6", "-1", "0.001", "NaN", "Infinity", "10000000000", "1,234.50"]) assert.equal(parseProposalDraft({ ...fields, total_amount: value }, "update").ok, false, String(value));
  assert.equal(parseProposalDraft({ ...fields, total_amount: "9999999999.99" }, "update").payload.total_amount, "9999999999.99");
  assert.equal(parseProposalDraft({ ...fields, total_amount: "0" }, "update").payload.total_amount, "0.00");
  assert.equal(parseProposalDraft({ ...fields, total_amount: "" }, "update").payload.total_amount, null);
});

test("structured terms cannot silently be flattened or exceed bounded input sizes", () => {
  for (const value of [[{ title: "Structured" }], Array(101).fill("item"), [" "], ["x".repeat(1001)], "text"]) assert.equal(parseProposalDraft({ ...fields, deliverables: value }, "update").ok, false);
  assert.equal(parseProposalDraft({ ...fields, deliverables: [" Item "] }, "update").payload.deliverables[0], "Item");
  assert.equal(parseProposalDraft({ ...fields, title: "a" }, "update").ok, false);
  assert.equal(parseProposalDraft({ ...fields, scope: "a".repeat(30001) }, "update").ok, false);
});

test("recipient and expiry validation rejects malformed identities and impossible dates", () => {
  for (const patch of [{ owner_id: "someone" }, { owner_kind: "staff" }, { expires_at: "2026-02-30T10:00:00Z" }, { expires_at: "tomorrow" }, { currency: "unknown" }]) assert.equal(parseProposalDraft({ ...create, ...patch }, "create").ok, false);
  assert.equal(parseProposalDraft({ ...create, expires_at: "2026-12-31T10:00:00Z" }, "create").payload.expires_at, "2026-12-31T10:00:00.000Z");
  assert.equal(validDraftVersion("2026-12-25T00:00:00.123456+00:00"), true);
  assert.equal(validDraftVersion(null), false);
  assert.equal(validDraftVersion("yesterday"), false);
});
