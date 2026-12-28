import test from "node:test";
import assert from "node:assert/strict";
import { commercialOwnerFilter, parseCommercialResponse, projectCommercialDocument, parseCommercialReview, commercialRpcError, isCommercialAction } from "../lib/client-commercial-policy.ts";

const owner = "00000000-0000-4000-8000-000000000001";
const organization = "00000000-0000-4000-8000-000000000100";
const record = "00000000-0000-4000-8000-000000000200";
const version = "a".repeat(64);
const timestamp = "2026-01-10T00:00:00Z";
const response = { id: record, action: "accept_proposal", version, accept: true };

test("commercial scope keeps individual ownership separate from organization membership", () => {
  assert.equal(commercialOwnerFilter(owner, []), `and(organization_id.is.null,client_id.eq.${owner})`);
  assert.equal(commercialOwnerFilter(owner, [organization, organization]), `and(organization_id.is.null,client_id.eq.${owner}),organization_id.in.(${organization})`);
  assert.throws(() => commercialOwnerFilter("id),status.eq.issued", []));
  assert.throws(() => commercialOwnerFilter(owner, ["invalid)"]));
});

test("commercial actions are allowlisted and cannot choose an unrelated next state", () => {
  assert.equal(isCommercialAction("constructor"), false);
  assert.equal(isCommercialAction("__proto__"), false);
  assert.equal(parseCommercialResponse({ ...response, action: "constructor" }).ok, false);
  assert.equal(parseCommercialResponse({ ...response, status: "issued" }).ok, false);
  assert.equal(parseCommercialResponse(response).ok, true);
});

test("acceptance needs the reviewed version and an explicit boolean confirmation", () => {
  for (const value of [{ ...response, version: null }, { ...response, version: "old" }, { ...response, accept: "true" }, { ...response, accept: false }]) assert.equal(parseCommercialResponse(value).ok, false);
  assert.equal(parseCommercialResponse({ ...response, action: "accept_agreement" }).data.kind, "agreement");
});

test("questions and change requests preserve meaningful text and reject malformed notes", () => {
  const input = { ...response, action: "request_agreement_revision", accept: false };
  assert.equal(parseCommercialResponse(input).ok, false);
  assert.equal(parseCommercialResponse({ ...input, note: {} }).ok, false);
  assert.equal(parseCommercialResponse({ ...input, note: "x".repeat(4001) }).ok, false);
  const parsed = parseCommercialResponse({ ...input, note: " Please explain the delivery date. " });
  assert.equal(parsed.ok, true);
  assert.equal(parsed.data.note, "Please explain the delivery date.");
});

test("read-only projections exclude internal approval and assignment data", () => {
  const document = projectCommercialDocument("proposal", { id: record, title: "Proposal", proposal_number: "P-200", status: "issued", issued_at: timestamp, total_amount: "9007199254740993.25", approved_by: owner, primary_pm_id: owner, internal_notes: "Not client content" });
  assert.equal(document.amount, "9007199254740993.25");
  assert.equal(Object.hasOwn(document, "approved_by"), false);
  assert.equal(Object.hasOwn(document, "primary_pm_id"), false);
  assert.equal(Object.hasOwn(document, "internal_notes"), false);
});

test("RPC review parsing validates identity/actions and strips internal extra fields", () => {
  const raw = { document: { id: record, kind: "proposal", number: "P-200", title: "Proposal", status: "issued", issued_at: timestamp, approved_by: owner }, version, actions: ["accept_proposal"], responses: [], document_link: null, private_audit: "not public" };
  const review = parseCommercialReview(raw);
  assert.equal(review.version, version);
  assert.equal(Object.hasOwn(review.document, "approved_by"), false);
  assert.equal(Object.hasOwn(review, "private_audit"), false);
  assert.equal(parseCommercialReview({ ...raw, actions: ["accept_agreement"] }), null);
  assert.equal(parseCommercialReview({ ...raw, version: "invalid" }), null);
  assert.equal(parseCommercialReview({ ...raw, responses: [{}] }), null);
});

test("an agreement cannot offer acceptance with an ambiguous file reference", () => {
  const raw = { document: { id: record, kind: "agreement", number: "A-200", title: "Agreement", status: "issued" }, version, actions: ["accept_agreement"], responses: [], document_link: null };
  assert.equal(parseCommercialReview(raw), null);
  assert.ok(parseCommercialReview({ ...raw, document_link: { document_id: organization } }));
  assert.equal(parseCommercialReview({ ...raw, document_link: { document_id: organization, media_file_id: owner } }), null);
});

test("missing deployment, lost access and stale reviews have distinct error outcomes", () => {
  assert.equal(commercialRpcError("PGRST202").status, 503);
  assert.equal(commercialRpcError("42501").status, 404);
  assert.equal(commercialRpcError("40001").status, 409);
  assert.equal(commercialRpcError("40P01").status, 409);
  assert.equal(commercialRpcError("22023").status, 400);
});
