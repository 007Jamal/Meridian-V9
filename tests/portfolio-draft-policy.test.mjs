import test from "node:test";
import assert from "node:assert/strict";
import { preparePortfolioDraft } from "../lib/portfolio-draft-policy.ts";

const valid = { title: "Clinic Booking Experience", slug: "clinic-booking-experience", summary: "A concept exploration of clinic scheduling and patient booking workflows.", description: "This concept explores how a clinic could make appointment scheduling clearer for staff and patients. It is design exploration only and does not represent delivered client work or measured outcomes.", projectType: "concept", clientName: "", industry: "Healthcare", seoTitle: "", seoDescription: "" };

test("portfolio draft keeps concept classification and canonical path explicit", () => {
  const result = preparePortfolioDraft(valid);
  assert.equal(result.ok, true);
  if (result.ok) {
    assert.equal(result.draft.projectType, "concept");
    assert.equal(result.draft.canonicalPath, "/portfolio/clinic-booking-experience");
    assert.equal(result.draft.consent, "unverified");
  }
});

test("portfolio draft rejects unsafe slugs, unsupported concept attribution and oversized search data", () => {
  assert.match(preparePortfolioDraft({ ...valid, slug: "../carepath" }).error, /lowercase URL slug/);
  assert.match(preparePortfolioDraft({ ...valid, clientName: "Named client" }).error, /cannot identify a client/);
  assert.match(preparePortfolioDraft({ ...valid, seoTitle: "x".repeat(141) }).error, /SEO title/);
});
