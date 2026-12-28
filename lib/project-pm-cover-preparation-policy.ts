export type ProjectPmCoverDraft = { primaryPmId: string; backupPmId: string | null; rationale: string };

const isUuid = (value: unknown): value is string => typeof value === "string" && /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(value);

export function prepareProjectPmCover(input: {
  candidateIds: unknown;
  primaryPmId: unknown;
  backupPmId: unknown;
  rationale: unknown;
}) {
  if (!Array.isArray(input.candidateIds) || input.candidateIds.length < 1 || input.candidateIds.length > 2 || input.candidateIds.some(id => !isUuid(id)) || new Set(input.candidateIds).size !== input.candidateIds.length) {
    return { ok: false as const, error: "Only current project primary and backup PM references can be reviewed." };
  }
  const candidateIds = input.candidateIds as string[];
  if (!isUuid(input.primaryPmId) || !candidateIds.includes(input.primaryPmId)) return { ok: false as const, error: "Choose a primary PM from the current project references." };
  const backupPmId = input.backupPmId === "" || input.backupPmId === null ? null : input.backupPmId;
  if (backupPmId !== null && (!isUuid(backupPmId) || !candidateIds.includes(backupPmId))) return { ok: false as const, error: "Choose a backup PM from the current project references or leave the role empty." };
  if (backupPmId === input.primaryPmId) return { ok: false as const, error: "Primary and backup PMs must be different people." };
  if (typeof input.rationale !== "string" || input.rationale.trim().length < 10 || input.rationale.length > 600) return { ok: false as const, error: "Enter a coverage rationale of 10–600 characters." };
  return { ok: true as const, draft: { primaryPmId: input.primaryPmId, backupPmId, rationale: input.rationale.trim() } satisfies ProjectPmCoverDraft };
}
