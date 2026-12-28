import test from "node:test";
import assert from "node:assert/strict";
import { hasDraftNoticeAcknowledgement } from "../lib/contact-notice-policy.ts";

test("contact acknowledgement is not treated as acceptance of unversioned draft terms", () => {
  assert.equal(hasDraftNoticeAcknowledgement({ draftNoticeAcknowledged: true }), true);
  assert.equal(hasDraftNoticeAcknowledgement({ draftNoticeAcknowledged: false }), false);
  assert.equal(hasDraftNoticeAcknowledgement({ consent: true }), false);
  assert.equal(hasDraftNoticeAcknowledgement(null), false);
  assert.equal(hasDraftNoticeAcknowledgement([]), false);
});
