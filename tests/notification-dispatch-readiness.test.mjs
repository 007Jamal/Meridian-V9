import test from "node:test";
import assert from "node:assert/strict";
import { notificationDispatchReadiness } from "../lib/notification-dispatch-readiness.ts";

test("notification readiness exposes configuration presence only, never provider values", () => {
  assert.deepEqual(notificationDispatchReadiness({ resendApiKey: "secret", resendFromEmail: "Meridian <mail@example.com>", dispatchSecret: "shared-secret" }), {
    providerKeyConfigured: true,
    senderAddressConfigured: true,
    senderAddressSource: "resend_from_email",
    dispatchSecretConfigured: true,
    deliveryVerified: false,
  });
});

test("contact sender is a safe fallback when the dedicated Resend sender is omitted", () => {
  const result = notificationDispatchReadiness({ contactFromEmail: "Meridian <contact@example.com>" });
  assert.equal(result.senderAddressConfigured, true);
  assert.equal(result.senderAddressSource, "contact_from_email");
  assert.equal(result.deliveryVerified, false);
});

test("missing and malformed bindings stay unconfigured without implying delivery failure", () => {
  assert.deepEqual(notificationDispatchReadiness({ resendApiKey: " ", resendFromEmail: undefined, dispatchSecret: 42 }), {
    providerKeyConfigured: false,
    senderAddressConfigured: false,
    senderAddressSource: "missing",
    dispatchSecretConfigured: false,
    deliveryVerified: false,
  });
});
