const uuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const dayPattern = /^\d{4}-\d{2}-\d{2}$/;

function validDay(value: unknown): value is string {
  return typeof value === "string" && dayPattern.test(value) && Number.isFinite(Date.parse(value)) && new Date(`${value}T00:00:00.000Z`).toISOString().slice(0, 10) === value;
}

export function adminProjectPmAvailability(profileId: string | null, values: unknown, startDate: string, endDate = startDate) {
  if (profileId === null) return { state: "unassigned" as const };
  if (!uuid.test(profileId) || !validDay(startDate) || !validDay(endDate) || startDate > endDate || !Array.isArray(values) || values.length > 100) throw new Error("PM availability unavailable");
  const rows = values.map(value => {
    if (!value || typeof value !== "object" || Array.isArray(value)) throw new Error("PM availability unavailable");
    const row = value as Record<string, unknown>;
    if (typeof row.profile_id !== "string" || !uuid.test(row.profile_id) || !validDay(row.start_date) || !validDay(row.end_date) || row.start_date > row.end_date || typeof row.status !== "string") throw new Error("PM availability unavailable");
    return { profileId: row.profile_id, startDate: row.start_date, endDate: row.end_date, status: row.status.trim().toLowerCase() };
  });
  if (rows.some(row => row.profileId !== profileId)) throw new Error("PM availability scope mismatch");
  return rows.some(row => row.status === "approved" && row.startDate <= endDate && row.endDate >= startDate) ? { state: "approved_leave_recorded" as const } : { state: "no_approved_leave_record_found" as const };
}
