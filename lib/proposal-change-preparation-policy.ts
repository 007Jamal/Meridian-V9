export type ProposalChangePreparation = {
  clientRequestSummary: string;
  revisedScopeSummary: string;
  clientResponse: string;
  internalRationale: string;
  nextAction: string;
};

export function reviewProposalChangePreparation(input: unknown) {
  if (!input || typeof input !== "object" || Array.isArray(input)) {
    return { ok: false as const, error: "Complete the proposal change plan before review." };
  }
  const source = input as Record<string, unknown>;
  const values = {
    clientRequestSummary: source.clientRequestSummary,
    revisedScopeSummary: source.revisedScopeSummary,
    clientResponse: source.clientResponse,
    internalRationale: source.internalRationale,
    nextAction: source.nextAction,
  };
  const limits: Record<keyof ProposalChangePreparation, number> = {
    clientRequestSummary: 2000,
    revisedScopeSummary: 3000,
    clientResponse: 2000,
    internalRationale: 2000,
    nextAction: 300,
  };
  const draft = {} as ProposalChangePreparation;
  for (const key of Object.keys(limits) as Array<keyof ProposalChangePreparation>) {
    const value = values[key];
    if (typeof value !== "string") return { ok: false as const, error: "Complete each proposal change field with text." };
    const text = value.trim();
    if (text.length < (key === "nextAction" ? 5 : 8) || text.length > limits[key]) {
      return { ok: false as const, error: `${key === "nextAction" ? "Next action" : "Each change summary"} must contain ${key === "nextAction" ? "5–300" : `8–${limits[key]}`} characters.` };
    }
    draft[key] = text;
  }
  return { ok: true as const, draft };
}
