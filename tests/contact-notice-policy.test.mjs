import test from "node:test";
import assert from "node:assert/strict";
import { contactInquiryInsert, hasDraftNoticeAcknowledgement } from "../lib/contact-notice-policy.ts";

test("contact acknowledgement is not treated as acceptance of unversioned draft terms", () => {
  assert.equal(hasDraftNoticeAcknowledgement({ draftNoticeAcknowledged: true }), true);
  assert.equal(hasDraftNoticeAcknowledgement({ draftNoticeAcknowledged: false }), false);
  assert.equal(hasDraftNoticeAcknowledgement({ consent: true }), false);
  assert.equal(hasDraftNoticeAcknowledgement(null), false);
  assert.equal(hasDraftNoticeAcknowledgement([]), false);
});

test("contact inquiry persistence keeps only business fields and does not retain the raw rate-limit IP", () => {
  const record = contactInquiryInsert({ name: "Amina", email: "amina@example.com", business: "Studio", what: "Website", budget: "", timeline: "Flexible", more: "Need a booking site", hear: "Referral" });
  assert.deepEqual(record, {
    name: "Amina",
    email: "amina@example.com",
    business_name: "Studio",
    service_interest: "Website",
    budget_range: null,
    timeline: "Flexible",
    message: "Need a booking site",
    referral_source: "Referral",
    status: "new",
    terms_accepted_at: null,
    privacy_accepted_at: null,
  });
  assert.equal(Object.hasOwn(record, "submitter_ip"), false);
});
