function configured(value: unknown) {
  return typeof value === "string" && value.trim().length > 0;
}

/** Reports safe configuration presence only; it does not establish provider connectivity or acceptance. */
export function paymentProviderReadiness(input: { paystackSecretKey?: unknown }) {
  return {
    serverCredentialConfigured: configured(input.paystackSecretKey),
    checkoutInitializerImplemented: false as const,
    signedWebhookRouteImplemented: false as const,
    durableSettlementImplemented: false as const,
    refundProcessingImplemented: false as const,
    reconciliationImplemented: false as const,
    taxReportingImplemented: false as const,
    sandboxAcceptanceVerified: false as const,
  };
}
