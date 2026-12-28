export const recoveryCheckpoints = [
  "Identify the approved backup source and its recovery window",
  "Confirm encryption and least-privilege access for the restore target",
  "Restore into an isolated non-production environment",
  "Verify authentication, authorization boundaries and data consistency",
  "Measure recovery time and data point against approved objectives",
  "Record approval, evidence, cleanup and follow-up ownership in the runbook",
] as const;

export type RecoveryPlanDraft = {
  service: string;
  scope: string;
  checkpoints: (typeof recoveryCheckpoints)[number][];
};

export type RecoveryPlanResult =
  | { ok: true; draft: RecoveryPlanDraft }
  | { ok: false; error: string };

export function prepareRecoveryPlan(input: {
  service: unknown;
  scope: unknown;
  checkpoints: unknown;
}): RecoveryPlanResult {
  if (typeof input.service !== "string") return { ok: false, error: "Enter the service or system in scope." };
  const service = input.service.trim();
  if (service.length < 2) return { ok: false, error: "Enter at least two non-space characters for the service or system." };
  if (service.length > 120) return { ok: false, error: "Service or system must be 120 characters or fewer." };
  if (typeof input.scope !== "string") return { ok: false, error: "Scope must be plain text." };
  const scope = input.scope.trim();
  if (scope.length > 240) return { ok: false, error: "Proposed scope must be 240 characters or fewer." };
  if (!Array.isArray(input.checkpoints) || input.checkpoints.length === 0) return { ok: false, error: "Select at least one recovery checkpoint to plan." };
  if (new Set(input.checkpoints).size !== input.checkpoints.length) return { ok: false, error: "Remove duplicate recovery checkpoints." };
  if (input.checkpoints.some(item => typeof item !== "string" || !recoveryCheckpoints.includes(item as (typeof recoveryCheckpoints)[number]))) {
    return { ok: false, error: "Choose checkpoints from the approved list." };
  }
  return { ok: true, draft: { service, scope, checkpoints: input.checkpoints as RecoveryPlanDraft["checkpoints"] } };
}
