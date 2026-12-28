export type NotificationDispatchReadinessInput = {
  resendApiKey?: unknown;
  resendFromEmail?: unknown;
  dispatchSecret?: unknown;
};

function configured(value: unknown) {
  return typeof value === "string" && value.trim().length > 0;
}

export function notificationDispatchReadiness(input: NotificationDispatchReadinessInput) {
  return {
    providerKeyConfigured: configured(input.resendApiKey),
    senderAddressConfigured: configured(input.resendFromEmail),
    dispatchSecretConfigured: configured(input.dispatchSecret),
    deliveryVerified: false as const,
  };
}
