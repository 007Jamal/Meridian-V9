type Row = Record<string, unknown>;
export const NOTIFICATION_STALE_OUTCOME_REVIEW_CODE = "delivery_outcome_unknown_after_worker_stop";
const uuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
function row(value: unknown): Row { if (!value || typeof value !== "object" || Array.isArray(value)) throw new Error("Invalid operations record"); return value as Row; }
function text(value: unknown) { return typeof value === "string" ? value : null; }
function id(value: unknown) { if (typeof value !== "string" || !uuid.test(value)) throw new Error("Invalid operations reference"); return value; }
function optionalId(value: unknown) { return value == null ? null : id(value); }
function boundedText(value: unknown, max: number, required = false) {
  if (value == null && !required) return null;
  if (typeof value !== "string" || value.length > max || (required && !value.trim())) throw new Error("Invalid bounded operations text");
  return value;
}
export function operationsPage(value: string | string[] | undefined) { const n = typeof value === "string" ? Number(value) : 1; return Number.isSafeInteger(n) && n > 0 ? Math.min(n,10000) : 1; }
export function supportCaseRecord(value: unknown) { const record=row(value); return {id:id(record.id),title:boundedText(record.title,160,true)!.trim(),status:boundedText(record.status,80,true)!.trim(),priority:boundedText(record.priority,40,true)!.trim(),createdAt:text(record.created_at),updatedAt:text(record.updated_at),description:boundedText(record.description,5000),clientMessage:boundedText(record.client_facing_message,2000),projectId:optionalId(record.project_id),organizationId:optionalId(record.organization_id),clientId:optionalId(record.client_id)}; }
export function supportResponsePreparationAllowed(value: unknown) { return typeof value === "string" && ["open", "in_progress", "waiting_for_client", "escalated"].includes(value.trim().toLowerCase()); }
export function notificationRecord(value:unknown){const record=row(value);if(typeof record.title!=="string"||typeof record.body!=="string"||typeof record.priority!=="string"||typeof record.notification_type!=="string")throw new Error("Notification unavailable");return {id:id(record.id),recipientId:id(record.recipient_id),title:text(record.title)!,body:text(record.body)!,priority:text(record.priority)!,type:text(record.notification_type)!,createdAt:text(record.created_at),readAt:text(record.read_at),dismissedAt:text(record.dismissed_at)};}
export function notificationDeliveryRecord(value: unknown) {
  const record = row(value), channel = boundedText(record.channel, 30, true)!.trim(), status = boundedText(record.status, 40, true)!.trim();
  if (!channel || !status || typeof record.attempt_count !== "number" || !Number.isSafeInteger(record.attempt_count) || record.attempt_count < 0 || record.attempt_count > 5) throw new Error("Notification delivery unavailable");
  const createdAt = optionalTimestamp(record.created_at);
  if (!createdAt) throw new Error("Notification delivery unavailable");
  const reviewRequired = record.error_message === NOTIFICATION_STALE_OUTCOME_REVIEW_CODE;
  return {
    id: id(record.id), notificationId: id(record.notification_id), channel, status, attemptCount: record.attempt_count,
    createdAt, updatedAt: optionalTimestamp(record.updated_at), lastAttemptAt: optionalTimestamp(record.last_attempt_at),
    sentAt: optionalTimestamp(record.sent_at), provider: boundedText(record.provider, 40), reviewRequired,
    reviewMessage: reviewRequired ? "Provider outcome may be unknown. Check Resend before any retry." : null,
  };
}
export function auditRecord(value:unknown){const record=row(value);if(typeof record.action!=="string")throw new Error("Audit record unavailable");return {id:id(record.id),action:text(record.action)!,targetTable:text(record.target_table),targetId:typeof record.target_id==="string"?record.target_id:null,summary:text(record.summary),createdAt:text(record.created_at)};}
function optionalTimestamp(value:unknown){if(value==null)return null;if(typeof value!=="string"||!value.includes("T")||!Number.isFinite(Date.parse(value)))throw new Error("Invalid operations timestamp");return value;}
export function permissionRequestRecord(value:unknown){
  const record=row(value),permissionKey=boundedText(record.permission_key,100,true)!.trim(),requestType=boundedText(record.request_type,50,true)!.trim(),scopeType=boundedText(record.scope_type,30,true)!.trim(),status=boundedText(record.status,80,true)!.trim();
  if(!/^[a-z][a-z0-9._-]{0,99}$/.test(permissionKey)||!(["global","project","department","organization"] as const).includes(scopeType as "global"|"project"|"department"|"organization"))throw new Error("Permission request unavailable");
  const requestedStartsAt=optionalTimestamp(record.requested_starts_at),requestedExpiresAt=optionalTimestamp(record.requested_expires_at),resolvedAt=optionalTimestamp(record.resolved_at);
  if(requestedStartsAt&&requestedExpiresAt&&Date.parse(requestedExpiresAt)<=Date.parse(requestedStartsAt))throw new Error("Permission request unavailable");
  return {id:id(record.id),requesterId:id(record.requester_id),permissionKey,requestType,scopeType,scopeId:optionalId(record.scope_id),reason:boundedText(record.reason,1000,true)!.trim(),status,requestedStartsAt,requestedExpiresAt,currentApproverId:optionalId(record.current_approver_id),resolvedAt,resolutionNote:boundedText(record.resolution_note,2000)};
}
export function permissionCatalogRecord(value:unknown){const record=row(value);if(typeof record.key!=="string"||typeof record.name!=="string"||typeof record.domain!=="string"||typeof record.is_sensitive!=="boolean")throw new Error("Permission catalog unavailable");return {id:record.key,key:record.key,name:record.name,domain:record.domain,sensitive:record.is_sensitive,description:text(record.description)};}
export function permissionGrantRecord(value:unknown){const r=row(value);if(typeof r.permission_key!=="string"||typeof r.grant_type!=="string"||typeof r.scope_type!=="string")throw new Error("Grant unavailable");return {id:id(r.id),userId:id(r.user_id),permissionKey:r.permission_key,grantType:r.grant_type,scopeType:r.scope_type,scopeId:typeof r.scope_id==="string"?r.scope_id:null,startsAt:optionalTimestamp(r.starts_at),expiresAt:optionalTimestamp(r.expires_at),revokedAt:optionalTimestamp(r.revoked_at),reason:text(r.reason)};}
export function personRecord(value: unknown) {
  const record = row(value);
  return { id: id(record.id), name: text(record.full_name) || "Unnamed account", email: text(record.email), role: text(record.role), relationship: text(record.relationship_type), departmentId: record.department_id == null ? null : id(record.department_id), activity: text(record.employment_status), suspended: Boolean(record.suspended_at) };
}
export function employmentRecord(value: unknown, kind: "employees" | "contractors") {
  const record = row(value);
  return { id: id(record.id), profileId: id(kind === "employees" ? record.profile_id : record.contractor_id), title: kind === "employees" ? text(record.job_title) || "Employee record" : "Contractor engagement", number: kind === "employees" ? text(record.employee_number) : null, status: text(kind === "employees" ? record.employment_status : record.status) || "Not recorded", startsAt: text(record.start_date), endsAt: text(record.end_date), scope: kind === "contractors" ? text(record.scope_summary) : null };
}
function calendarDate(value: unknown) {
  if (typeof value !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(value) || new Date(`${value}T00:00:00Z`).toISOString().slice(0, 10) !== value) throw new Error("Leave record unavailable");
  return value;
}
export function leaveRecord(value: unknown) {
  const record = row(value), startDate = calendarDate(record.start_date), endDate = calendarDate(record.end_date);
  const leaveType = boundedText(record.leave_type, 80, true)!.trim(), status = boundedText(record.status, 80, true)!.trim();
  if (!leaveType || !status || startDate > endDate) throw new Error("Leave record unavailable");
  return { id: id(record.id), profileId: id(record.profile_id), leaveType, startDate, endDate, status, createdAt: optionalTimestamp(record.created_at) };
}
export function recruitmentOpeningRecord(value: unknown) {
  const record = row(value), title = boundedText(record.title, 160, true)!.trim(), status = boundedText(record.status, 80, true)!.trim();
  if (!title || !status) throw new Error("Recruitment opening unavailable");
  return { id: id(record.id), title, status, employmentType: boundedText(record.employment_type, 80), departmentId: optionalId(record.department_id), description: boundedText(record.description, 5000), createdAt: optionalTimestamp(record.created_at) };
}
export function recruitmentApplicantRecord(value: unknown, openingId: string) {
  id(openingId); const record = row(value), name = boundedText(record.name, 200, true)!.trim(), email = boundedText(record.email, 254, true)!.trim(), stage = boundedText(record.stage, 80, true)!.trim();
  if (record.opening_id !== openingId || !name || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || !stage) throw new Error("Recruitment applicant unavailable");
  return { id: id(record.id), openingId, name, email, stage, createdAt: optionalTimestamp(record.created_at) };
}
export function ownMembershipIds(value: unknown[], actorId: string, key: "conversation_id" | "channel_id") {
  id(actorId); const ids = value.map(value => { const record = row(value); if (record.profile_id !== actorId || record.left_at !== null) throw new Error("Current membership required"); return id(record[key]); });
  if (new Set(ids).size !== ids.length) throw new Error("Ambiguous membership"); return ids;
}
export function internalConversation(value: unknown, members: string[]) {
  const record = row(value), reference = id(record.id);
  if (!members.includes(reference)) throw new Error("Participant required");
  return { id: reference, title: text(record.title) || "Conversation", status: text(record.status) || "Not recorded", updatedAt: text(record.updated_at) };
}
export function internalChannel(value: unknown, members: string[]) {
  const record = row(value), reference = id(record.id);
  if (!members.includes(reference) || typeof record.is_private !== "boolean" || typeof record.is_archived !== "boolean") throw new Error("Channel membership required");
  return { id: reference, name: text(record.name) || "Channel", type: text(record.channel_type) || "Not recorded", private: record.is_private, archived: record.is_archived };
}
export function communicationScopeAllows(value:unknown,kind:"conversations"|"channels",departmentId:string|null,projects:string[],globalProjects:boolean,superAdmin:boolean){
  const record=row(value);if(!Object.hasOwn(record,"project_id"))return false;
  if(record.project_id!==null&&(typeof record.project_id!=="string"||!uuid.test(record.project_id)||(!globalProjects&&!superAdmin&&!projects.includes(record.project_id))))return false;
  if(kind==="channels"){
    if(!Object.hasOwn(record,"department_id"))return false;
    if(record.department_id!==null&&(typeof record.department_id!=="string"||!uuid.test(record.department_id)||(!superAdmin&&record.department_id!==departmentId)))return false;
  }
  return true;
}
export type ResourceActor = { id: string; departmentId: string | null; relationship: string | null; superAdmin: boolean; manage: boolean; engagementCurrent: boolean };
export function hasCurrentEngagement(values:unknown[],actorId:string,now=new Date()){
  id(actorId);const today=now.toISOString().slice(0,10);
  return values.map(value=>{
    const record=row(value);id(record.id);if(record.contractor_id!==actorId)throw new Error("Foreign engagement");
    for(const key of ["start_date","end_date"]){const date=record[key];if(date!==null&&(typeof date!=="string"||!/^\d{4}-\d{2}-\d{2}$/.test(date)||!Number.isFinite(Date.parse(date))||new Date(date).toISOString().slice(0,10)!==date))throw new Error("Invalid engagement dates");}
    return record.status==="active"&&(record.start_date===null||String(record.start_date)<=today)&&(record.end_date===null||String(record.end_date)>=today);
  }).some(Boolean);
}
export function internalWorkingRelationship(value:unknown){return ["employee","staff","internal"].includes(String(value));}
function employee(actor: ResourceActor) { return internalWorkingRelationship(actor.relationship); }
export function resourceAudienceFilter(actor: ResourceActor) {
  id(actor.id); if (actor.departmentId) id(actor.departmentId);
  if (actor.superAdmin) return null;
  const audiences = employee(actor) ? ["staff", "all_staff", "staff_and_contractors"] : actor.relationship === "contractor" && actor.engagementCurrent ? ["staff_and_contractors"] : [];
  if (!audiences.length) throw new Error("Audience cannot be verified");
  const audience = [`audience.in.(${audiences.join(",")})`, ...(employee(actor) && actor.departmentId ? [`and(audience.eq.department,department_id.eq.${actor.departmentId})`] : [])];
  const status = actor.manage ? `or(status.eq.published,and(status.eq.draft,created_by.eq.${actor.id}))` : "status.eq.published";
  const department = employee(actor) && actor.departmentId ? `or(department_id.is.null,department_id.eq.${actor.departmentId})` : "department_id.is.null";
  return `and(or(${audience.join(",")}),${status},${department})`;
}
export function resourceVisible(value: unknown, actor: ResourceActor) {
  const record = row(value);
  if (actor.superAdmin) return true;
  if (!["audience", "department_id", "status", "created_by"].every(key => Object.hasOwn(record,key))) return false;
  if (record.department_id !== null && (!employee(actor) || record.department_id !== actor.departmentId)) return false;
  const audience = (employee(actor) && ["staff","all_staff"].includes(String(record.audience))) || (record.audience === "staff_and_contractors" && (employee(actor) || (actor.relationship === "contractor"&&actor.engagementCurrent))) || (record.audience === "department" && employee(actor) && actor.departmentId !== null && record.department_id === actor.departmentId);
  return audience && (record.status === "published" || (record.status === "draft" && actor.manage && record.created_by === actor.id));
}
export function resourceRecord(value: unknown, actor: ResourceActor) {
  const record = row(value);
  if (!resourceVisible(record, actor) || !Number.isSafeInteger(record.version_number) || Number(record.version_number) < 1 || typeof record.requires_acknowledgement !== "boolean") throw new Error("Resource unavailable");
  let external: string | null = null;
  try { const url = new URL(String(record.external_url)); if (url.protocol === "https:" && !url.username && !url.password) external = url.href; } catch {}
  return { id: id(record.id), title: text(record.title) || "Resource", type: text(record.resource_type), category: text(record.category), summary: text(record.summary), content: text(record.content), audience: text(record.audience), status: text(record.status), version: Number(record.version_number), requiresAcknowledgement: record.requires_acknowledgement, publishedAt: text(record.published_at), external };
}
export function ownAcknowledgement(value: unknown, actorId: string, resourceId: string, version: number) {
  const record = row(value);
  if (record.profile_id !== actorId || record.resource_id !== resourceId || record.version_number !== version || typeof record.acknowledged_at !== "string" || !Number.isFinite(Date.parse(record.acknowledged_at))) throw new Error("Invalid acknowledgement");
  return { at: record.acknowledged_at };
}
export function prepareResource(input: { title: string; summary: string; content: string; type: string; audience: string; change: string; acknowledgement: boolean }) {
  const title=input.title.trim(), summary=input.summary.trim(), content=input.content.trim(), change=input.change.trim();
  if (title.length < 3 || title.length > 160 || summary.length > 1000) return { ok: false as const, error: "Use a title of 3–160 characters and a summary of at most 1,000 characters." };
  if (content.length < 20 || content.length > 20000 || change.length < 5 || change.length > 1000) return { ok: false as const, error: "Use 20–20,000 characters for the resource and 5–1,000 for its version note." };
  if (!["guide","policy","checklist","training","template"].includes(input.type) || !["staff","staff_and_contractors","department"].includes(input.audience)) return { ok: false as const, error: "Choose a resource type and an explicit audience." };
  return { ok: true as const, draft: { title, summary, content, change, type: input.type, audience: input.audience, acknowledgement: input.acknowledgement } };
}
