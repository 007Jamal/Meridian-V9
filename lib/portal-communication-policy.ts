type Row = Record<string, unknown>;
const uuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
function row(value: unknown): Row { if (!value || typeof value !== "object" || Array.isArray(value)) throw new Error("Invalid communication record"); return value as Row; }
function reference(value: unknown) { if (typeof value !== "string" || !uuid.test(value)) throw new Error("Invalid communication reference"); return value; }
function text(value: unknown) { return typeof value === "string" ? value : null; }
function label(labels: Record<string, string>, value: unknown, fallback: string) { const result = labels[String(value)]; return typeof result === "string" ? result : fallback; }
export const clientConversationTypes = ["project", "support", "client_project", "client_support"];
export type ConversationScope = { userId: string; members: string[]; organizations: string[]; projects: string[] };
export function activeConversationIds(value: unknown[], userId: string) {
  reference(userId);
  const ids = value.map(value => {
    const member = row(value);
    if (member.profile_id !== userId || !Object.hasOwn(member, "left_at") || member.left_at !== null) throw new Error("Inactive conversation membership");
    return reference(member.conversation_id);
  });
  if (new Set(ids).size !== ids.length) throw new Error("Ambiguous membership");
  return ids;
}
export function conversationContextFilter(scope: ConversationScope) {
  [scope.userId, ...scope.members, ...scope.organizations, ...scope.projects].forEach(reference);
  const org = scope.organizations.length ? `or(client_organization_id.is.null,client_organization_id.in.(${scope.organizations.join(",")}))` : "client_organization_id.is.null";
  const project = scope.projects.length ? `or(project_id.is.null,project_id.in.(${scope.projects.join(",")}))` : "project_id.is.null";
  return `and(${org},${project})`;
}
export function clientConversation(value: unknown, scope: ConversationScope) {
  const record = row(value), id = reference(record.id);
  if (!scope.members.includes(id) || !clientConversationTypes.includes(String(record.conversation_type))) throw new Error("Unavailable client conversation");
  if (!["project_id", "client_organization_id"].every(key => Object.hasOwn(record, key))) throw new Error("Missing conversation context");
  if (record.client_organization_id !== null && !scope.organizations.includes(String(record.client_organization_id))) throw new Error("Organization membership required");
  if (record.project_id !== null && !scope.projects.includes(String(record.project_id))) throw new Error("Project access required");
  const projectConversation = ["project", "client_project"].includes(String(record.conversation_type));
  if (projectConversation && record.project_id === null) throw new Error("Missing project");
  const normalizedStatus = typeof record.status === "string" ? record.status.trim().toLowerCase() : "";
  const statuses: Record<string, string> = { open: "Open", closed: "Closed", resolved: "Resolved", archived: "Archived" };
  return { id, title: text(record.title) || (projectConversation ? "Project conversation" : "Support conversation"), kind: projectConversation ? "Project" : "Support", status: label(statuses, normalizedStatus, "Update pending"), canReply: normalizedStatus === "open", updatedAt: text(record.updated_at), projectId: record.project_id as string | null };
}
export function clientMessage(value: unknown, conversationId: string, userId: string) {
  const record = row(value);
  if (record.conversation_id !== conversationId || record.message_type !== "message" || !Object.hasOwn(record, "deleted_at")) throw new Error("Unexpected message");
  if (record.deleted_at !== null && typeof record.deleted_at !== "string") throw new Error("Invalid removal state");
  if (record.deleted_at === null && typeof record.body !== "string") throw new Error("Invalid message body");
  return { id: reference(record.id), body: record.deleted_at === null ? String(record.body) : "This message was removed.", own: record.sender_id === userId, createdAt: text(record.created_at), edited: record.deleted_at === null && typeof record.edited_at === "string", removed: record.deleted_at !== null };
}
export function safeNotificationPath(value: unknown) {
  if (typeof value !== "string" || value.length > 2048 || !value.startsWith("/") || value.startsWith("//") || /[\u0000-\u0020\u007f\\%]/.test(value)) return null;
  try {
    const target = new URL(value, "https://portal.invalid");
    if (target.origin !== "https://portal.invalid") return null;
    const roots = ["projects", "proposals", "agreements", "invoices", "messages", "enquiries", "organizations", "support", "bookings", "documents", "notifications"];
    const parts = target.pathname.split("/").slice(1);
    if (target.pathname === "/portal" || /^\/portal\/(meetings|payments|referrals)$/.test(target.pathname) || /^\/portal\/profile(?:\/(edit|preferences))?$/.test(target.pathname)) return target.pathname;
    if (parts[0] === "portal" && roots.includes(parts[1]) && (parts.length === 2 || (parts.length === 3 && uuid.test(parts[2])))) return target.pathname;
    return null;
  } catch { return null; }
}
export function safeNotificationEmailAction(value: unknown, origin: unknown) {
  const path = safeNotificationPath(value);
  if (!path || typeof origin !== "string") return null;
  try {
    const base = new URL(origin);
    if (base.protocol !== "https:" || base.username || base.password || base.pathname !== "/" || base.search || base.hash) return null;
    return new URL(path, base.origin).toString();
  } catch { return null; }
}
export function clientNotification(value: unknown, userId: string) {
  const record = row(value);
  if (record.recipient_id !== userId || !Object.hasOwn(record, "dismissed_at") || record.dismissed_at !== null || !Object.hasOwn(record, "read_at") || (record.read_at !== null && typeof record.read_at !== "string")) throw new Error("Unavailable notification");
  const priorities: Record<string, string> = { normal: "Normal", important: "Important", urgent: "Urgent" };
  return { id: reference(record.id), title: text(record.title) || "Account update", body: text(record.body) || "", priority: label(priorities, record.priority, "Normal"), read: record.read_at !== null, createdAt: text(record.created_at), action: safeNotificationPath(record.action_url) };
}
export function notificationView(value: string | string[] | undefined) { return value === "unread" ? "unread" : "all"; }
export function preparePortalMessage(value: string) {
  const body = value.trim();
  if (!body || body.length > 4000) return { ok: false as const, error: "Write a message using 1–4,000 characters." };
  return { ok: true as const, body };
}
