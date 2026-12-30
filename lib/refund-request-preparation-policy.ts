const amountPattern = /^(0|[1-9]\d{0,29})(\.\d{1,12})?$/;

export type RefundRequestDraft = { requestType: "full" | "partial"; amount: string; reason: string };

export function refundRequestDraftMarkdown(input: {
  invoiceNumber: string;
  paymentId: string;
  paymentAmount: string;
  currency: string;
  recordedStatus: string;
  draft: RefundRequestDraft;
}) {
  return [
    "# Meridian refund request preparation",
    "",
    "**Status: Local draft only.** This file is not submitted, approved or processed and is not evidence that funds were returned. The recorded payment status is not proof of provider settlement or refund eligibility.",
    "",
    `**Invoice:** ${input.invoiceNumber}`,
    `**Payment record:** ${input.paymentId}`,
    `**Recorded payment status:** ${input.recordedStatus}`,
    `**Amount on payment record:** ${input.paymentAmount} ${input.currency}`,
    `**Request type:** ${input.draft.requestType === "full" ? "Full refund request" : "Partial refund request"}`,
    `**Requested amount:** ${input.draft.amount} ${input.currency}`,
    "",
    "## Reason supplied",
    "",
    input.draft.reason,
    "",
    "Any future request must be submitted through an authorized Meridian workflow and reviewed against settlement and prior-refund evidence.",
  ].join("\n");
}

function decimalUnits(value: string, scale: number) {
  const [whole, fraction = ""] = value.split(".");
  return BigInt(whole) * BigInt(10) ** BigInt(scale) + BigInt((fraction + "0".repeat(scale)).slice(0, scale) || "0");
}

export function reviewRefundRequestDraft(input: unknown, paymentAmount: string) {
  if (!input || typeof input !== "object" || Array.isArray(input) || !amountPattern.test(paymentAmount)) {
    return { ok: false as const, error: "Refund details are unavailable. Reopen the payment record before preparing a request." };
  }
  const source = input as Record<string, unknown>;
  if (source.requestType !== "full" && source.requestType !== "partial") return { ok: false as const, error: "Choose a full or partial refund request." };
  if (typeof source.amount !== "string" || !amountPattern.test(source.amount.trim())) {
    return { ok: false as const, error: "Enter a positive amount using digits and an optional decimal point." };
  }
  const amount = source.amount.trim();
  if (!/[1-9]/.test(amount.replace(".", ""))) {
    return { ok: false as const, error: "The requested amount must be greater than zero." };
  }
  const scale = Math.max(amount.split(".")[1]?.length ?? 0, paymentAmount.split(".")[1]?.length ?? 0);
  const requestedUnits = decimalUnits(amount, scale);
  const paymentUnits = decimalUnits(paymentAmount, scale);
  if (requestedUnits > paymentUnits) {
    return { ok: false as const, error: "The requested amount cannot exceed this recorded payment." };
  }
  if (source.requestType === "full" && requestedUnits !== paymentUnits) return { ok: false as const, error: "A full refund request must match the recorded payment amount exactly." };
  if (source.requestType === "partial" && requestedUnits >= paymentUnits) return { ok: false as const, error: "A partial refund request must be less than the recorded payment amount." };
  if (typeof source.reason !== "string" || source.reason.trim().length < 20 || source.reason.length > 1000) {
    return { ok: false as const, error: "Explain the request in 20–1000 characters." };
  }
  return { ok: true as const, draft: { requestType: source.requestType as RefundRequestDraft["requestType"], amount, reason: source.reason.trim() } };
}
