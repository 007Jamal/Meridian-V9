import test from "node:test";
import assert from "node:assert/strict";
import { inquiryListQuery, inquiryProposalSeed } from "../lib/inquiry-policy.ts";

test("enquiry searches bound pagination, search size and selectable columns", () => {
  for (const page of ["0", "-1", "Infinity", "1.5", ["2", "3"]]) assert.equal(inquiryListQuery({ page }).page, 1);
  assert.equal(inquiryListQuery({ page: "999999" }).page, 10000);
  assert.equal(inquiryListQuery({ q: " a ", field: "email" }).q, "a");
  assert.equal(inquiryListQuery({ field: "internal_explanation" }).field, "name");
  assert.ok(inquiryListQuery({ q: "a".repeat(101) }).error);
});

test("proposal seeds use submitted requirements without inferring recipient identity", () => {
  const seed = inquiryProposalSeed({ id: "source", name: "Guest contact", business_name: "Guest business", service_interest: "Website", message: " Build a booking website. " });
  assert.deepEqual(seed, { title: "Website proposal", summary: "Prepared for Guest business.", scope: "Build a booking website." });
  assert.equal(Object.hasOwn(seed, "client_id"), false);
  const bounded = inquiryProposalSeed({ id: "source", name: "Guest", business_name: null, service_interest: "x".repeat(200), message: "x".repeat(31000) });
  assert.equal(bounded.title.length, 180); assert.equal(bounded.scope.length, 30000);
});
