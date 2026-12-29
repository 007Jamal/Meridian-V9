import test from "node:test";
import assert from "node:assert/strict";
import { emailPreferenceDecision, MAX_NOTIFICATION_DELIVERY_ATTEMPTS, notificationClaimed, notificationRetryDisposition } from "../lib/notification-dispatch-policy.ts";

const id = "00000000-0000-4000-8000-000000000123";

test("notification worker proceeds only when its conditional update returns the exact delivery ID", () => {
  assert.equal(notificationClaimed({ id }, null, id), true);
  assert.equal(notificationClaimed(null, null, id), false);
  assert.equal(notificationClaimed({ id: "00000000-0000-4000-8000-000000000124" }, null, id), false);
  assert.equal(notificationClaimed({ id }, new Error("claim failed"), id), false);
  assert.equal(notificationClaimed([{ id }], null, id), false);
});

test("notification dispatch honors routine and urgent email preferences and fails closed when unavailable", () => {
  const preferences = { profile_id: id, email_enabled: true, urgent_email_enabled: true };
  assert.equal(emailPreferenceDecision(preferences, id, "normal"), "enabled");
  assert.equal(emailPreferenceDecision(preferences, id, "urgent"), "enabled");
  assert.equal(emailPreferenceDecision({ ...preferences, email_enabled: false }, id, "normal"), "disabled");
  assert.equal(emailPreferenceDecision({ ...preferences, email_enabled: false }, id, "urgent"), "disabled");
  assert.equal(emailPreferenceDecision({ ...preferences, urgent_email_enabled: false }, id, "urgent"), "disabled");
  assert.equal(emailPreferenceDecision({ ...preferences, urgent_email_enabled: false }, id, "normal"), "enabled");
  assert.equal(emailPreferenceDecision(null, id, "normal"), "unavailable");
  assert.equal(emailPreferenceDecision({ ...preferences, profile_id: "other" }, id, "normal"), "unavailable");
  assert.equal(emailPreferenceDecision({ ...preferences, email_enabled: null }, id, "normal"), "unavailable");
});

test("notification provider failures stop retrying at the configured attempt limit", () => {
  assert.equal(notificationRetryDisposition(1), "retry");
  assert.equal(notificationRetryDisposition(MAX_NOTIFICATION_DELIVERY_ATTEMPTS - 1), "retry");
  assert.equal(notificationRetryDisposition(MAX_NOTIFICATION_DELIVERY_ATTEMPTS), "exhausted");
  for (const invalid of [0, -1, 1.5, "5", null]) assert.equal(notificationRetryDisposition(invalid), "invalid");
});
