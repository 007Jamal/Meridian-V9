import test from "node:test";
import assert from "node:assert/strict";
import { notificationDispatchReadiness } from "../lib/notification-dispatch-readiness.ts";

test("notification readiness exposes configuration presence only, never provider values", () => {
  assert.deepEqual(notificationDispatchReadiness({ resendApiKey: "secret", resendFromEmail: "Meridian <mail@example.com>", dispatchSecret: "shared-secret" }), {
    providerKeyConfigured: true,
    senderAddressConfigured: true,
    dispatchSecretConfigured: true,
    deliveryVerified: false,
  });
});

test("missing and malformed bindings stay unconfigured without implying delivery failure", () => {
  assert.deepEqual(notificationDispatchReadiness({ resendApiKey: " ", resendFromEmail: undefined, dispatchSecret: 42 }), {
    providerKeyConfigured: false,
    senderAddressConfigured: false,
    dispatchSecretConfigured: false,
    deliveryVerified: false,
  });
});
