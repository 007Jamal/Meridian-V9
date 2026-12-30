export type NotificationDispatchReadinessInput = {
  resendApiKey?: unknown;
  resendFromEmail?: unknown;
  contactFromEmail?: unknown;
  dispatchSecret?: unknown;
};

function configured(value: unknown) {
  return typeof value === "string" && value.trim().length > 0;
}

export function notificationDispatchReadiness(input: NotificationDispatchReadinessInput) {
  const senderAddressSource = configured(input.resendFromEmail)
    ? "resend_from_email" as const
    : configured(input.contactFromEmail)
      ? "contact_from_email" as const
      : "missing" as const;
  return {
    providerKeyConfigured: configured(input.resendApiKey),
    senderAddressConfigured: senderAddressSource !== "missing",
    senderAddressSource,
    dispatchSecretConfigured: configured(input.dispatchSecret),
    deliveryVerified: false as const,
  };
}
