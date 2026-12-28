const uuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const responseEligibleStatuses = new Set(["submitted", "under_review", "needs_information"]);

export function projectChangeRequestResponseEligible(status: unknown) {
  return typeof status === "string" && responseEligibleStatuses.has(status.trim().toLowerCase());
}

export function projectChangeRequestsForResponse<T extends { status: string }>(requests: readonly T[]) {
  return requests.filter(request => projectChangeRequestResponseEligible(request.status));
}

function safeText(value: unknown, max: number) {
  return typeof value === "string" ? value.trim().slice(0, max) || null : null;
}

function validDate(value: unknown) {
  return typeof value === "string" && Number.isFinite(Date.parse(value)) ? value : null;
}

export function adminProjectChangeRequest(value: unknown, projectId: string) {
  if (!value || typeof value !== "object" || Array.isArray(value) || !uuid.test(projectId)) throw new Error("Change request unavailable");
  const row = value as Record<string, unknown>;
  if (typeof row.id !== "string" || !uuid.test(row.id) || row.project_id !== projectId || typeof row.title !== "string" || !row.title.trim() || typeof row.description !== "string" || !row.description.trim()) throw new Error("Change request unavailable");
  return {
    id: row.id,
    title: row.title.trim().slice(0, 200),
    description: row.description.trim().slice(0, 8000),
    reason: safeText(row.reason, 2000),
    status: safeText(row.status, 80) ?? "Status not recorded",
    clientMessage: safeText(row.client_facing_message, 5000),
    createdAt: validDate(row.created_at),
    updatedAt: validDate(row.updated_at),
  };
}
