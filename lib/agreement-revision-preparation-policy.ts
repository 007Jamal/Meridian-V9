export type AgreementRevisionPreparation = {
  currentVersion: string;
  proposedVersion: string;
  clientChangeSummary: string;
  reason: string;
  internalContext: string;
};

export function reviewAgreementRevisionPreparation(input: unknown) {
  if (!input || typeof input !== "object" || Array.isArray(input)) {
    return { ok: false as const, error: "Complete the revision details before review." };
  }
  const source = input as Record<string, unknown>;
  const currentVersion = typeof source.currentVersion === "string" ? source.currentVersion.trim() : "";
  const proposedVersion = typeof source.proposedVersion === "string" ? source.proposedVersion.trim() : "";
  const clientChangeSummary = typeof source.clientChangeSummary === "string" ? source.clientChangeSummary.trim() : "";
  const reason = typeof source.reason === "string" ? source.reason.trim() : "";
  const internalContext = typeof source.internalContext === "string" ? source.internalContext.trim() : "";

  if (!currentVersion || currentVersion.length > 40) return { ok: false as const, error: "The current agreement version is unavailable." };
  if (!/^[A-Za-z0-9][A-Za-z0-9._-]{0,39}$/.test(proposedVersion)) return { ok: false as const, error: "Use a proposed version with 1–40 letters, numbers, dots, underscores or hyphens." };
  if (proposedVersion === currentVersion) return { ok: false as const, error: "The proposed version must differ from the issued version." };
  if (clientChangeSummary.length < 8 || clientChangeSummary.length > 2000) return { ok: false as const, error: "Describe the client-facing change in 8–2,000 characters." };
  if (reason.length < 8 || reason.length > 1000) return { ok: false as const, error: "Explain why the revision is needed in 8–1,000 characters." };
  if (internalContext.length > 2000) return { ok: false as const, error: "Keep internal context under 2,000 characters." };
  return { ok: true as const, draft: { currentVersion, proposedVersion, clientChangeSummary, reason, internalContext } };
}
