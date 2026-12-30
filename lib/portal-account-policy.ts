type Row = Record<string, unknown>;
export type DocumentScope = { userId: string; organizations: string[]; projects: string[] };
const uuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
function row(value: unknown): Row {
  if (!value || typeof value !== "object" || Array.isArray(value)) throw new Error("Invalid account record");
  return value as Row;
}
function text(value: unknown) { return typeof value === "string" ? value : null; }
function reference(value: unknown) { if (typeof value !== "string" || !uuid.test(value)) throw new Error("Invalid reference"); return value; }
export function documentOwnerFilter(scope: DocumentScope) {
  [scope.userId, ...scope.organizations, ...scope.projects].forEach(reference);
  const individual = [`owner_profile_id.eq.${scope.userId}`, ...(scope.projects.length ? [`project_id.in.(${scope.projects.join(",")})`] : [])];
  return [`and(client_organization_id.is.null,or(${individual.join(",")}))`, ...(scope.organizations.length ? [`client_organization_id.in.(${scope.organizations.join(",")})`] : [])].join(",");
}
export function ownsClientDocument(value: unknown, scope: DocumentScope) {
  const record = row(value);
  if (!["owner_profile_id", "client_organization_id", "project_id"].every(key => Object.hasOwn(record, key))) return false;
  if (record.client_organization_id != null) return scope.organizations.includes(String(record.client_organization_id));
  return record.owner_profile_id === scope.userId || (typeof record.project_id === "string" && scope.projects.includes(record.project_id));
}
export function clientDocument(value: unknown) {
  const record = row(value);
  if (record.visibility !== "client" || record.status !== "active" || !Number.isSafeInteger(record.version_number) || Number(record.version_number) < 1) throw new Error("Unavailable document");
  return {
    id: reference(record.id), title: text(record.title) || "Shared document", description: text(record.description),
    number: text(record.document_number), type: text(record.document_type)?.replaceAll("_", " ") || "Document",
    version: Number(record.version_number), issuedAt: text(record.issued_at), createdAt: text(record.created_at), expiresAt: text(record.expires_at),
  };
}
export function clientBooking(value: unknown, userId: string) {
  const record = row(value);
  if (record.client_id !== userId) throw new Error("Unavailable booking");
  const statuses: Record<string, string> = { pending: "Pending confirmation", requested: "Requested", confirmed: "Confirmed", booked: "Confirmed", completed: "Completed", cancelled: "Cancelled", canceled: "Cancelled", expired: "Expired" };
  const types: Record<string, string> = { consultation: "Consultation", discovery: "Discovery call", project_review: "Project review", meeting: "Meeting" };
  return { id: reference(record.id), title: types[String(record.type)] || "Meridian booking", status: statuses[String(record.status)] || "Update pending", createdAt: text(record.created_at), availabilityId: record.availability_id == null ? null : reference(record.availability_id) };
}
export function clientSlot(value: unknown) {
  const record = row(value), start = text(record.start_time), end = text(record.end_time);
  if (!start || !end || !Number.isFinite(Date.parse(start)) || !Number.isFinite(Date.parse(end)) || Date.parse(end) <= Date.parse(start)) throw new Error("Invalid time slot");
  return { id: reference(record.id), start, end };
}
export function accountDetails(value: unknown, userId: string) {
  const record = row(value);
  if (record.id !== userId) throw new Error("Unavailable profile");
  return { name: text(record.full_name) || "", username: text(record.username) || "", email: text(record.email) || "" };
}
export function accountPreferences(value: unknown, userId: string) {
  const record = row(value);
  if (record.profile_id !== userId || typeof record.in_app_enabled !== "boolean" || typeof record.email_enabled !== "boolean") throw new Error("Unavailable preferences");
  return { inApp: record.in_app_enabled, email: record.email_enabled };
}
export function prepareProfile(input: { name: string; username: string }) {
  const name = input.name.trim(), username = input.username.trim();
  if (name.length < 2 || name.length > 120) return { ok: false as const, error: "Enter your name using 2–120 characters." };
  if (!/^[a-zA-Z0-9_]{3,40}$/.test(username)) return { ok: false as const, error: "Use 3–40 letters, numbers or underscores for your username." };
  return { ok: true as const, draft: { name, username } };
}
export function preparePreferences(input: { inApp: boolean | null; email: boolean | null }) {
  if (typeof input.inApp !== "boolean" || typeof input.email !== "boolean") return { ok: false as const, error: "Choose a preference for both in-app and email updates." };
  return { ok: true as const, draft: { inApp: input.inApp, email: input.email } };
}
export function consultationDateInTimezone(now: Date, timezone: string) {
  try {
    if (!timezone.trim()) return null;
    const parts = new Intl.DateTimeFormat("en", { timeZone: timezone, year: "numeric", month: "2-digit", day: "2-digit" }).formatToParts(now);
    return ["year", "month", "day"].map(type => parts.find(part => part.type === type)?.value).join("-");
  } catch { return null; }
}
export function prepareConsultation(input: { purpose: string; date: string; time: string; timezone: string; message: string }, now = new Date()) {
  if (!["consultation", "project_review", "other"].includes(input.purpose)) return { ok: false as const, error: "Choose the purpose of your call." };
  const today = consultationDateInTimezone(now, input.timezone);
  if (!today) return { ok: false as const, error: "Enter a valid time zone, such as Africa/Lagos or Europe/London." };
  if (!/^\d{4}-\d{2}-\d{2}$/.test(input.date) || !Number.isFinite(Date.parse(input.date)) || new Date(input.date).toISOString().slice(0, 10) !== input.date || input.date < today) return { ok: false as const, error: "Choose today or a future date in your selected time zone." };
  if (!["morning", "afternoon", "evening"].includes(input.time)) return { ok: false as const, error: "Choose a preferred time of day." };
  const message = input.message.trim();
  if (message.length < 10 || message.length > 3000) return { ok: false as const, error: "Describe your call in 10–3,000 characters." };
  return { ok: true as const, draft: { purpose: input.purpose, date: input.date, time: input.time, timezone: input.timezone.trim(), message } };
}
