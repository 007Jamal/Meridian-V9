import test from "node:test";
import assert from "node:assert/strict";
import { emailPreferenceDecision, MAX_NOTIFICATION_DELIVERY_ATTEMPTS, NOTIFICATION_PROCESSING_STALE_AFTER_MS, notificationClaimed, notificationRetryDisposition, notificationRetryEligibilityFilter, notificationStaleProcessingCutoff } from "../lib/notification-dispatch-policy.ts";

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

test("notification retry query delays attempts with bounded backoff", () => {
  const now = new Date("2026-01-01T00:10:00.000Z");
  assert.equal(notificationRetryEligibilityFilter(now), [
    "and(attempt_count.eq.0,last_attempt_at.is.null)",
    "and(attempt_count.eq.1,last_attempt_at.lt.2026-01-01T00:09:00.000Z)",
    "and(attempt_count.eq.2,last_attempt_at.lt.2026-01-01T00:05:00.000Z)",
    "and(attempt_count.eq.3,last_attempt_at.lt.2025-12-31T23:40:00.000Z)",
    "and(attempt_count.eq.4,last_attempt_at.lt.2025-12-31T22:10:00.000Z)",
  ].join(","));
  assert.throws(() => notificationRetryEligibilityFilter(new Date("invalid")), TypeError);
});

test("stale notification claims become reviewable without automatic retry", () => {
  const now = new Date("2026-01-01T00:10:00.000Z");
  assert.equal(NOTIFICATION_PROCESSING_STALE_AFTER_MS, 10 * 60_000);
  assert.equal(notificationStaleProcessingCutoff(now), "2026-01-01T00:00:00.000Z");
  assert.throws(() => notificationStaleProcessingCutoff(new Date("invalid")), TypeError);
});
