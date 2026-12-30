type Row = Record<string, unknown>;
const uuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
function row(value: unknown): Row { if (!value || typeof value !== "object" || Array.isArray(value)) throw new Error("Invalid overview record"); return value as Row; }
function id(value: unknown) { if (typeof value !== "string" || !uuid.test(value)) throw new Error("Invalid overview reference"); return value; }
function text(value: unknown) { return typeof value === "string" ? value : null; }
function label(map: Record<string, string>, value: unknown, fallback: string) { const result = map[String(value).toLowerCase().replaceAll(" ", "_")]; return typeof result === "string" ? result : fallback; }
export function paymentReference(value: unknown) { return typeof value === "string" && /^[a-zA-Z0-9][a-zA-Z0-9_.:-]{0,199}$/.test(value) ? value : null; }
export function paymentStatus(value: unknown) {
  const status = text(value)?.toLowerCase() || "unknown";
  return { label: label({ pending: "Pending confirmation", processing: "Processing", initiated: "Initiated", successful: "Recorded successful", failed: "Recorded failed", cancelled: "Cancelled", refunded: "Refund recorded", partially_refunded: "Partial refund recorded" }, status, "Status update pending"), terminal: ["successful", "failed", "cancelled", "refunded", "partially_refunded"].includes(status) };
}
export function receiptStatus(value: unknown) { return label({ issued: "Issued", active: "Active record", voided: "Voided", cancelled: "Cancelled", superseded: "Superseded" }, value, "Status update pending"); }
export function safeMeetingUrl(value: unknown) {
  if (typeof value !== "string" || value.length > 2048) return null;
  try { const url = new URL(value); return url.protocol === "https:" && !url.username && !url.password ? url.href : null; }
  catch { return null; }
}
export function meetingTimeLabel(value: unknown, timezone: unknown, dateStyle: "medium" | "full" = "medium") {
  if (typeof value !== "string" || !Number.isFinite(Date.parse(value)) || typeof timezone !== "string" || !timezone || timezone.length > 80) return "Meeting time unavailable";
  try { return new Intl.DateTimeFormat("en", { dateStyle, timeStyle: "short", timeZone: timezone }).format(new Date(value)); }
  catch { return "Meeting time unavailable"; }
}
export function paymentReturnRecord(value: unknown, userId: string, reference: string) {
  const record = row(value);
  if (record.client_id !== userId || record.provider_reference !== reference) throw new Error("Payment return unavailable");
  return { id: id(record.id), invoiceId: id(record.invoice_id) };
}
export function clientReferral(value: unknown, userId: string) {
  const record = row(value);
  if (record.referrer_id !== userId || typeof record.status !== "string" || record.status.length > 80) throw new Error("Referral unavailable");
  const createdAt = text(record.created_at), paidAt = text(record.paid_at);
  if (!createdAt || !createdAt.includes("T") || !Number.isFinite(Date.parse(createdAt)) || (paidAt !== null && (!paidAt.includes("T") || !Number.isFinite(Date.parse(paidAt))))) throw new Error("Referral unavailable");
  return { id: id(record.id), status: label({ pending: "Pending review", approved: "Approved record", paid: "Payout recorded", cancelled: "Cancelled", rejected: "Not approved" }, record.status.trim(), "Update pending"), createdAt, paidAt };
}
export type MeetingScope = { userId: string; organizations: string[]; projects: string[] };
export function meetingScopeFilter(scope: MeetingScope) {
  [scope.userId, ...scope.organizations, ...scope.projects].forEach(id);
  const owner = `and(organization_id.is.null,client_id.eq.${scope.userId})`;
  const owners = scope.organizations.length ? `or(${owner},organization_id.in.(${scope.organizations.join(",")}))` : owner;
  const project = scope.projects.length ? `or(project_id.is.null,project_id.in.(${scope.projects.join(",")}))` : "project_id.is.null";
  return `and(${owners},${project})`;
}
export function clientMeeting(value: unknown, scope: MeetingScope) {
  const record = row(value);
  if (!["organization_id", "client_id", "project_id"].every(key => Object.hasOwn(record, key))) throw new Error("Missing meeting context");
  if (record.organization_id === null ? record.client_id !== scope.userId : !scope.organizations.includes(String(record.organization_id))) throw new Error("Meeting ownership unavailable");
  if (record.project_id !== null && !scope.projects.includes(String(record.project_id))) throw new Error("Meeting project unavailable");
  const startsAt = text(record.starts_at), endsAt = text(record.ends_at), timezone = text(record.timezone);
  if (!startsAt || !Number.isFinite(Date.parse(startsAt)) || (endsAt !== null && (!Number.isFinite(Date.parse(endsAt)) || Date.parse(endsAt) <= Date.parse(startsAt))) || !timezone) throw new Error("Invalid meeting time");
  new Intl.DateTimeFormat("en", { timeZone: timezone }).format(new Date(startsAt));
  const normalizedStatus = typeof record.status === "string" ? record.status.trim().toLowerCase().replace(/[\s-]+/g, "_") : "";
  const canJoin = ["scheduled", "confirmed", "in_progress"].includes(normalizedStatus);
  const join = canJoin ? safeMeetingUrl(record.meeting_url) : null;
  return { id: id(record.id), title: text(record.title) || "Meridian meeting", status: label({ scheduled: "Scheduled", confirmed: "Confirmed", in_progress: "In progress", completed: "Completed", cancelled: "Cancelled", no_show: "Not attended" }, normalizedStatus, "Update pending"), startsAt, endsAt, timezone, join, projectId: record.project_id as string | null, agenda: text(record.agenda), clientNotes: text(record.client_notes) };
}
export function clientMinutes(value: unknown, meetingId: string) {
  const record = row(value);
  if (record.meeting_id !== meetingId || record.client_visible !== true || !["approved", "published"].includes(String(record.status))) throw new Error("Minutes not shared");
  return { id: id(record.id), summary: text(record.summary), decisions: text(record.decisions), actions: text(record.action_items), nextSteps: text(record.next_steps) };
}
export function projectPreview(value: unknown, index = 0) {
  const record = row(value);
  const status = text(record.client_facing_status) || label({ enquiry: "Enquiry", proposed: "Proposed", planning: "Planning", active: "Active", in_progress: "In Progress", ready_for_client_review: "Ready for Client Review", revision: "Revision", completed: "Completed", on_hold: "On Hold", cancelled: "Cancelled" }, record.status, "Update pending");
  return { id: id(record.id), title: text(record.title) || "Your project", serviceType: text(record.service_type), status, clientFacingStatus: text(record.client_facing_status), statusMessage: text(record.client_status_message), nextAction: null, createdAt: text(record.created_at) || "", progress: null, dueDate: null, summary: text(record.client_status_message) || "Open the project workspace for delivery updates and next steps.", accent: index % 2 ? "from-[#dce9f8] via-[#9db7dd] to-[#526e9d]" : "from-[#9bb9e7] via-[#557fc7] to-[#142b4f]" };
}
