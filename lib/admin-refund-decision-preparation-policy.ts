export type RefundDecisionReviewCopy = {
  recordId: string;
  paymentId: string;
  amountLabel: string;
  status: string;
  requestedAt: string;
  recommendation: "approve" | "decline";
  rationale: string;
};

function text(value: string) {
  return value.replace(/\r\n?/g, "\n").trim();
}

function blockquote(value: string) {
  return text(value).split("\n").map(line => `> ${line}`).join("\n");
}

/** Creates a local review artifact only; it carries no decision or provider evidence. */
export function adminRefundDecisionReviewMarkdown(input: RefundDecisionReviewCopy) {
  const recommendation = input.recommendation === "approve"
    ? "Recommend approval for separate processing review"
    : "Recommend decline";
  return [
    "# Refund recommendation review copy",
    "",
    "**Status: local preparation only.** This file is not a recorded decision, provider instruction, refund confirmation, audit event or client notification.",
    "",
    `- Refund record: ${text(input.recordId)}`,
    `- Payment record: ${text(input.paymentId)}`,
    `- Requested amount: ${text(input.amountLabel)}`,
    `- Recorded status: ${text(input.status)}`,
    `- Request date recorded: ${text(input.requestedAt)}`,
    "",
    `## Recommendation\n\n${recommendation}`,
    "",
    "## Internal rationale",
    "",
    blockquote(input.rationale),
    "",
    "## Checks still required before any refund",
    "",
    "- Verify the original settled payment and current refundable balance.",
    "- Confirm independent authorization and separation of duties.",
    "- Process through the authorized provider flow and verify its result.",
    "- Reconcile the refund against the original payment and notify the client through the approved workflow.",
    "",
  ].join("\n");
}
