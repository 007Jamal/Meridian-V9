import test from "node:test";
import assert from "node:assert/strict";
import { DEFAULT_NOTIFICATION_DISPATCH_LIMIT, MAX_NOTIFICATION_DISPATCH_LIMIT, parseNotificationDispatchLimit } from "../lib/notification-dispatch-request.ts";

test("notification dispatcher defaults only for an object without a limit", () => {
  assert.equal(parseNotificationDispatchLimit({}), DEFAULT_NOTIFICATION_DISPATCH_LIMIT);
  assert.equal(parseNotificationDispatchLimit({ other: true }), DEFAULT_NOTIFICATION_DISPATCH_LIMIT);
});

test("notification dispatcher accepts only integer limits in the supported range", () => {
  assert.equal(parseNotificationDispatchLimit({ limit: 1 }), 1);
  assert.equal(parseNotificationDispatchLimit({ limit: MAX_NOTIFICATION_DISPATCH_LIMIT }), MAX_NOTIFICATION_DISPATCH_LIMIT);
  for (const limit of [0, -1, 1.5, 101, "25", null, true, Number.NaN, Number.POSITIVE_INFINITY]) {
    assert.equal(parseNotificationDispatchLimit({ limit }), null, `expected ${String(limit)} to be rejected`);
  }
});

test("notification dispatcher rejects non-object JSON values", () => {
  for (const value of [null, [], "25", 25, true]) assert.equal(parseNotificationDispatchLimit(value), null);
});
