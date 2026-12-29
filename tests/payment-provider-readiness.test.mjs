import test from "node:test";
import assert from "node:assert/strict";
import { paymentProviderReadiness } from "../lib/payment-provider-readiness.ts";

test("Paystack readiness reports presence only and keeps unsupported payment operations unavailable", () => {
  const missing = paymentProviderReadiness({ paystackSecretKey: "  " });
  assert.equal(missing.serverCredentialConfigured, false);
  assert.equal(missing.checkoutInitializerImplemented, false);
  assert.equal(missing.signedWebhookRouteImplemented, false);
  assert.equal(missing.durableSettlementImplemented, false);
  assert.equal(missing.refundProcessingImplemented, false);
  assert.equal(missing.reconciliationImplemented, false);
  assert.equal(missing.taxReportingImplemented, false);
  assert.equal(missing.sandboxAcceptanceVerified, false);

  const configured = paymentProviderReadiness({ paystackSecretKey: "server-secret-value" });
  assert.deepEqual(configured, {
    serverCredentialConfigured: true,
    checkoutInitializerImplemented: false,
    signedWebhookRouteImplemented: false,
    durableSettlementImplemented: false,
    refundProcessingImplemented: false,
    reconciliationImplemented: false,
    taxReportingImplemented: false,
    sandboxAcceptanceVerified: false,
  });
  assert.equal(JSON.stringify(configured).includes("server-secret-value"), false);
});
