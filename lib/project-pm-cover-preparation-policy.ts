export type ProjectPmCoverDraft = { primaryPmId: string; backupPmId: string | null; rationale: string }
  & { startDate: string; endDate: string; primaryAvailability: "approved_leave_recorded" | "no_approved_leave_record_found" | "not_checked"; backupAvailability: "approved_leave_recorded" | "no_approved_leave_record_found" | "not_checked" | "unassigned" };

const isUuid = (value: unknown): value is string => typeof value === "string" && /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(value);
const isValidDay = (value: unknown): value is string => typeof value === "string" && /^\d{4}-\d{2}-\d{2}$/.test(value) && Number.isFinite(Date.parse(value)) && new Date(`${value}T00:00:00.000Z`).toISOString().slice(0, 10) === value;

export function prepareProjectPmCover(input: {
  candidateIds: unknown;
  primaryPmId: unknown;
  backupPmId: unknown;
  startDate: unknown;
  endDate: unknown;
  availabilityAvailable: unknown;
  leaveRecords: unknown;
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
  if (!isValidDay(input.startDate) || !isValidDay(input.endDate) || input.startDate > input.endDate) return { ok: false as const, error: "Choose a valid coverage period with an end date on or after its start date." };
  const startDate = input.startDate;
  const endDate = input.endDate;
  if (typeof input.availabilityAvailable !== "boolean") return { ok: false as const, error: "Availability evidence could not be reviewed for this period." };
  let primaryAvailability: ProjectPmCoverDraft["primaryAvailability"] = "not_checked";
  let backupAvailability: ProjectPmCoverDraft["backupAvailability"] = backupPmId ? "not_checked" : "unassigned";
  if (input.availabilityAvailable) {
    if (!Array.isArray(input.leaveRecords) || input.leaveRecords.length > 100) return { ok: false as const, error: "Approved leave evidence could not be reviewed for this period." };
    try {
      const records = input.leaveRecords.map(value => {
        if (!value || typeof value !== "object" || Array.isArray(value)) throw new Error("Invalid leave evidence");
        const record = value as Record<string, unknown>;
        if (!isUuid(record.profile_id) || !candidateIds.includes(record.profile_id) || !isValidDay(record.start_date) || !isValidDay(record.end_date) || record.start_date > record.end_date || typeof record.status !== "string") throw new Error("Invalid leave evidence");
        return { profileId: record.profile_id, startDate: record.start_date, endDate: record.end_date, status: record.status.trim().toLowerCase() };
      });
      const overlaps = (profileId: string) => records.some(record => record.profileId === profileId && record.status === "approved" && record.startDate <= endDate && record.endDate >= startDate);
      primaryAvailability = overlaps(input.primaryPmId) ? "approved_leave_recorded" : "no_approved_leave_record_found";
      if (backupPmId) {
        backupAvailability = overlaps(backupPmId) ? "approved_leave_recorded" : "no_approved_leave_record_found";
      }
    } catch {
      return { ok: false as const, error: "Approved leave evidence could not be reviewed for this period." };
    }
  } else if (!Array.isArray(input.leaveRecords) || input.leaveRecords.length !== 0) {
    return { ok: false as const, error: "Unavailable HR data cannot be used as availability evidence." };
  }
  if (typeof input.rationale !== "string" || input.rationale.trim().length < 10 || input.rationale.length > 600) return { ok: false as const, error: "Enter a coverage rationale of 10–600 characters." };
  return { ok: true as const, draft: { primaryPmId: input.primaryPmId, backupPmId, startDate, endDate, primaryAvailability, backupAvailability, rationale: input.rationale.trim() } satisfies ProjectPmCoverDraft };
}
