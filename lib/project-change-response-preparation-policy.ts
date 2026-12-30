export type ProjectChangeResponseDraft = {
  requestId: string;
  direction: "request_information" | "prepare_revised_scope" | "explain_constraints";
  clientExplanation: string;
  internalRationale: string;
  nextAction: string;
};

const uuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export function prepareProjectChangeResponse(input: {
  requestIds: unknown;
  requestId: unknown;
  direction: unknown;
  clientExplanation: unknown;
  internalRationale: unknown;
  nextAction: unknown;
}) {
  if (!Array.isArray(input.requestIds) || input.requestIds.length < 1 || input.requestIds.length > 25 || input.requestIds.some(id => typeof id !== "string" || !uuid.test(id)) || new Set(input.requestIds).size !== input.requestIds.length) {
    return { ok: false as const, error: "Choose from the current project's verified change requests." };
  }
  if (typeof input.requestId !== "string" || !uuid.test(input.requestId) || !input.requestIds.includes(input.requestId)) return { ok: false as const, error: "Choose a change request from this project." };
  if (!["request_information", "prepare_revised_scope", "explain_constraints"].includes(String(input.direction))) return { ok: false as const, error: "Choose a response direction." };
  const bounded = (value: unknown, min: number, max: number) => typeof value === "string" && value.trim().length >= min && value.length <= max;
  if (!bounded(input.clientExplanation, 10, 2000)) return { ok: false as const, error: "Enter a client explanation of 10–2,000 characters." };
  if (!bounded(input.internalRationale, 10, 2000)) return { ok: false as const, error: "Enter an internal rationale of 10–2,000 characters." };
  if (!bounded(input.nextAction, 3, 500)) return { ok: false as const, error: "Enter a next action of 3–500 characters." };
  return { ok: true as const, draft: {
    requestId: input.requestId,
    direction: input.direction as ProjectChangeResponseDraft["direction"],
    clientExplanation: (input.clientExplanation as string).trim(),
    internalRationale: (input.internalRationale as string).trim(),
    nextAction: (input.nextAction as string).trim(),
  } satisfies ProjectChangeResponseDraft };
}
