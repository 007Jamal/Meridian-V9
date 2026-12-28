import test from "node:test";
import assert from "node:assert/strict";
import { notificationClaimed } from "../lib/notification-dispatch-policy.ts";

const id = "00000000-0000-4000-8000-000000000123";

test("notification worker proceeds only when its conditional update returns the exact delivery ID", () => {
  assert.equal(notificationClaimed({ id }, null, id), true);
  assert.equal(notificationClaimed(null, null, id), false);
  assert.equal(notificationClaimed({ id: "00000000-0000-4000-8000-000000000124" }, null, id), false);
  assert.equal(notificationClaimed({ id }, new Error("claim failed"), id), false);
  assert.equal(notificationClaimed([{ id }], null, id), false);
});
