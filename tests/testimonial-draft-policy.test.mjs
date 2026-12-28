import test from "node:test";
import assert from "node:assert/strict";
import { prepareTestimonialDraft } from "../lib/testimonial-draft-policy.ts";

const valid = { attribution: "A client", relationship: "Custom software project", quote: "The team helped us make our project goals clear and kept the delivery process easy to follow." };

test("testimonial preparation trims public copy and keeps consent explicitly unverified", () => {
  const result = prepareTestimonialDraft({ ...valid, attribution: " A client " });
  assert.equal(result.ok, true);
  if (result.ok) assert.equal(result.draft.consent, "unverified");
});

test("testimonial preparation rejects missing context, short copy and contact details", () => {
  assert.match(prepareTestimonialDraft({ ...valid, relationship: " " }).error, /relationship context/);
  assert.match(prepareTestimonialDraft({ ...valid, quote: "Too short" }).error, /testimonial text/);
  assert.match(prepareTestimonialDraft({ ...valid, quote: `${valid.quote} Reach me at client@example.invalid` }).error, /email addresses or phone numbers/);
  assert.match(prepareTestimonialDraft({ ...valid, attribution: "+1 (555) 123-4567" }).error, /email addresses or phone numbers/);
});
