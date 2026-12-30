export type PermissionDecision = "approve" | "decline";

export function permissionDecisionEligibility(input: {
  requesterId: unknown;
  approverId: unknown;
  reviewerId: unknown;
  status: unknown;
}) {
  const requesterId = typeof input.requesterId === "string" ? input.requesterId : "";
  const approverId = typeof input.approverId === "string" ? input.approverId : "";
  const reviewerId = typeof input.reviewerId === "string" ? input.reviewerId : "";
  const status = typeof input.status === "string" ? input.status.trim().toLowerCase() : "";

  if (!requesterId || !reviewerId || !status) return { eligible: false as const, reason: "We could not verify the requester, reviewer and current request status." };
  if (requesterId === reviewerId) return { eligible: false as const, reason: "You cannot review your own permission request. A different approver must handle it." };
  if (status !== "pending") return { eligible: false as const, reason: `This request is ${status}; decision preparation is available only while its status is pending.` };
  if (!approverId) return { eligible: false as const, reason: "No current approver is assigned. Route this request through its approval chain before preparing a decision." };
  if (approverId !== reviewerId) return { eligible: false as const, reason: "You are not the current assigned approver for this request." };
  return { eligible: true as const, reason: "" };
}

export function preparePermissionDecision(input: {
  eligible: boolean;
  decision: unknown;
  reason: unknown;
  scopeReviewed: unknown;
  durationReviewed: unknown;
}) {
  if (!input.eligible) return { ok: false as const, error: "This permission request is not eligible for decision preparation." };
  const decision = input.decision;
  if (decision !== "approve" && decision !== "decline") return { ok: false as const, error: "Choose whether to recommend approval or decline before reviewing this preparation." };
  if (typeof input.reason !== "string") return { ok: false as const, error: "Enter a reason for the proposed decision." };
  const reason = input.reason.trim();
  if (reason.length < 10 || reason.length > 1000) return { ok: false as const, error: "Enter 10–1,000 characters explaining this proposed decision." };
  if (input.scopeReviewed !== true) return { ok: false as const, error: "Confirm that you reviewed the exact requested permission and scope." };
  if (input.durationReviewed !== true) return { ok: false as const, error: "Confirm that you reviewed the requested start and expiry dates." };
  const normalizedDecision: PermissionDecision = decision === "approve" ? "approve" : "decline";
  return { ok: true as const, draft: { decision: normalizedDecision, reason, scopeReviewed: true as const, durationReviewed: true as const } };
}
