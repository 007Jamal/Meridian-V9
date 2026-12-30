import { cache } from "react";
import { requireAdminAccess } from "@/lib/admin-core";
import { createServiceClient } from "@/lib/supabase/service";
import { applicationRole } from "@/lib/access-policy";
import { clientMessage } from "@/lib/portal-communication-policy";
import { auditRecord, communicationScopeAllows, employmentRecord, hasCurrentEngagement, internalChannel, internalConversation, internalWorkingRelationship, leaveRecord, notificationDeliveryRecord, notificationRecord, ownAcknowledgement, ownMembershipIds, permissionCatalogRecord, permissionGrantRecord, permissionRequestRecord, personRecord, recruitmentApplicantRecord, recruitmentOpeningRecord, resourceAudienceFilter, resourceRecord, supportCaseRecord, type ResourceActor } from "@/lib/admin-operations-policy";

export const operationsAccess = cache(async (permission: string) => requireAdminAccess(permission));
export async function loadSupportCases(page=1,id?:string){
  const access=await operationsAccess("clients.view");if(!access.allowed)return {ok:false as const,status:403};
  try{let query=access.supabase.from("support_cases").select("id,title,status,priority,created_at,updated_at,description,client_facing_message,client_id,organization_id,project_id").order("updated_at",{ascending:false}).order("id").range((page-1)*25,(page-1)*25+25);if(id)query=query.eq("id",id);const result=await query;if(result.error||(id&&(result.data?.length??0)>1))throw new Error("Support unavailable");const rows=(result.data??[]).map(supportCaseRecord);if(id&&!rows.length)return {ok:false as const,status:404};return {ok:true as const,rows:rows.slice(0,25),hasMore:rows.length>25};}catch{return {ok:false as const,status:503};}
}
export async function loadAdminNotifications(page=1){const access=await operationsAccess("notifications.manage");if(!access.allowed||!access.user)return {ok:false as const,status:403};try{const result=await access.supabase.from("notifications").select("id,recipient_id,notification_type,title,body,priority,created_at,read_at,dismissed_at").order("created_at",{ascending:false}).order("id").range((page-1)*25,(page-1)*25+25);if(result.error)throw new Error("Notifications unavailable");const rows=(result.data??[]).map(value=>notificationRecord(value));return {ok:true as const,rows:rows.slice(0,25),hasMore:rows.length>25};}catch{return {ok:false as const,status:503};}}
export async function loadAdminNotificationDeliveries(page=1){const access=await operationsAccess("notifications.manage");if(!access.allowed||!access.user)return {ok:false as const,status:403};try{const result=await createServiceClient().from("notification_deliveries").select("id,notification_id,channel,status,attempt_count,created_at,updated_at,last_attempt_at,sent_at,provider,error_message").order("updated_at",{ascending:false}).order("id").range((page-1)*25,(page-1)*25+25);if(result.error)throw new Error("Delivery records unavailable");const rows=(result.data??[]).map(value=>notificationDeliveryRecord(value));return {ok:true as const,rows:rows.slice(0,25),hasMore:rows.length>25};}catch{return {ok:false as const,status:503};}}
export async function loadAdminNotification(id:string){const access=await operationsAccess("notifications.manage");if(!access.allowed||!access.user)return {ok:false as const,status:403};try{const result=await access.supabase.from("notifications").select("id,recipient_id,notification_type,title,body,priority,created_at,read_at,dismissed_at").eq("id",id).limit(2);if(result.error||(result.data?.length??0)>1)throw new Error("Notification unavailable");if(!result.data?.length)return {ok:false as const,status:404};return {ok:true as const,record:notificationRecord(result.data[0])};}catch{return {ok:false as const,status:503};}}
export async function loadAuditEvents(page=1){const access=await operationsAccess("audit.view");if(!access.allowed)return {ok:false as const,status:403};try{const result=await access.supabase.from("audit_log").select("id,action,target_table,target_id,summary,created_at").order("created_at",{ascending:false}).order("id").range((page-1)*25,(page-1)*25+25);if(result.error)throw new Error("Audit unavailable");const rows=(result.data??[]).map(auditRecord);return {ok:true as const,rows:rows.slice(0,25),hasMore:rows.length>25};}catch{return {ok:false as const,status:503};}}
export async function loadAuditEvent(id:string){const access=await operationsAccess("audit.view");if(!access.allowed)return {ok:false as const,status:403};try{const result=await access.supabase.from("audit_log").select("id,action,target_table,target_id,summary,created_at").eq("id",id).limit(2);if(result.error||(result.data?.length??0)>1)throw new Error("Audit event unavailable");if(!result.data?.length)return {ok:false as const,status:404};return {ok:true as const,record:auditRecord(result.data[0])};}catch{return {ok:false as const,status:503};}}
export async function loadPermissionRequests(page=1){const access=await operationsAccess("permissions.manage");if(!access.allowed)return {ok:false as const,status:403};try{const result=await access.supabase.from("permission_requests").select("id,requester_id,permission_key,request_type,scope_type,scope_id,reason,status,requested_starts_at,requested_expires_at,current_approver_id,resolved_at,resolution_note,created_at").order("created_at",{ascending:false}).order("id").range((page-1)*25,(page-1)*25+25);if(result.error)throw new Error("Permission requests unavailable");const rows=(result.data??[]).map(permissionRequestRecord);return {ok:true as const,rows:rows.slice(0,25),hasMore:rows.length>25};}catch{return {ok:false as const,status:503};}}
export async function loadPermissionRequest(id:string){const access=await operationsAccess("permissions.manage");if(!access.allowed)return {ok:false as const,status:403};try{const result=await access.supabase.from("permission_requests").select("id,requester_id,permission_key,request_type,scope_type,scope_id,reason,status,requested_starts_at,requested_expires_at,current_approver_id,resolved_at,resolution_note,created_at,updated_at").eq("id",id).limit(2);if(result.error||(result.data?.length??0)>1)throw new Error("Permission request unavailable");if(!result.data?.length)return {ok:false as const,status:404};return {ok:true as const,record:permissionRequestRecord(result.data[0])};}catch{return {ok:false as const,status:503};}}
export async function loadPermissionCatalog(page=1){const access=await operationsAccess("permissions.manage");if(!access.allowed)return {ok:false as const,status:403};try{const result=await access.supabase.from("permissions").select("key,name,domain,description,is_sensitive").order("domain").order("name").order("key").range((page-1)*25,(page-1)*25+25);if(result.error)throw new Error("Permission catalog unavailable");const rows=(result.data??[]).map(permissionCatalogRecord);return {ok:true as const,rows:rows.slice(0,25),hasMore:rows.length>25};}catch{return {ok:false as const,status:503};}}
export async function loadPermissionCatalogEntry(key:string){const access=await operationsAccess("permissions.manage");if(!access.allowed)return {ok:false as const,status:403};try{const result=await access.supabase.from("permissions").select("key,name,domain,description,is_sensitive").eq("key",key).limit(2);if(result.error||(result.data?.length??0)>1)throw new Error("Permission catalog unavailable");if(!result.data?.length)return {ok:false as const,status:404};return {ok:true as const,record:permissionCatalogRecord(result.data[0])};}catch{return {ok:false as const,status:503};}}
export async function loadPermissionGrants(page=1){const access=await operationsAccess("permissions.manage");if(!access.allowed)return {ok:false as const,status:403};try{const result=await access.supabase.from("permission_grants").select("id,user_id,permission_key,grant_type,scope_type,scope_id,starts_at,expires_at,revoked_at,reason").order("created_at",{ascending:false}).order("id").range((page-1)*25,(page-1)*25+25);if(result.error)throw new Error("Grants unavailable");const rows=(result.data??[]).map(permissionGrantRecord);return {ok:true as const,rows:rows.slice(0,25),hasMore:rows.length>25};}catch{return {ok:false as const,status:503};}}
export async function loadPermissionGrant(id:string){const access=await operationsAccess("permissions.manage");if(!access.allowed)return {ok:false as const,status:403};try{const result=await access.supabase.from("permission_grants").select("id,user_id,permission_key,grant_type,scope_type,scope_id,starts_at,expires_at,revoked_at,reason").eq("id",id).limit(2);if(result.error||(result.data?.length??0)>1)throw new Error("Grant unavailable");if(!result.data?.length)return {ok:false as const,status:404};return {ok:true as const,record:permissionGrantRecord(result.data[0])};}catch{return {ok:false as const,status:503};}}
export async function loadPeople(page = 1, id?: string) {
  const access=await operationsAccess("staff.view"); if(!access.allowed) return {ok:false as const,status:403};
  try {
    let query=access.supabase.from("profiles").select("id,full_name,email,role,relationship_type,department_id,employment_status,suspended_at").order("full_name").order("id").range((page-1)*25,(page-1)*25+25);
    if(id) query=query.eq("id",id); const result=await query;
    if(result.error || (id&&(result.data?.length??0)>1)) throw new Error("People unavailable");
    const rows=(result.data??[]).map(value=>{const record=personRecord(value);if(id&&record.id!==id)throw new Error("Unexpected person");return record;});
    if(id&&!rows.length)return {ok:false as const,status:404}; return {ok:true as const,rows:rows.slice(0,25),hasMore:rows.length>25};
  }catch{return {ok:false as const,status:503};}
}
export async function loadEmployment(kind:"employees"|"contractors",page=1,id?:string){
  const access=await operationsAccess("hr.view");if(!access.allowed)return {ok:false as const,status:403};
  try{
    const table=kind==="employees"?"employee_records":"contractor_engagements", columns=kind==="employees"?"id,profile_id,employee_number,job_title,employment_status,start_date,end_date":"id,contractor_id,status,start_date,end_date,scope_summary";
    let query=access.supabase.from(table).select(columns).order("created_at",{ascending:false}).order("id").range((page-1)*25,(page-1)*25+25);
    if(id)query=query.eq("id",id);const result=await query;if(result.error||(id&&(result.data?.length??0)>1))throw new Error("HR unavailable");
    const rows=(result.data??[]).map(value=>{const record=employmentRecord(value,kind);if(id&&record.id!==id)throw new Error("Unexpected HR record");return record;});
    if(id&&!rows.length)return {ok:false as const,status:404};return {ok:true as const,rows:rows.slice(0,25),hasMore:rows.length>25};
  }catch{return {ok:false as const,status:503};}
}
export const loadLeaveRecords=cache(async(page=1,id?:string)=>{
  const access=await operationsAccess("hr.view");if(!access.allowed)return {ok:false as const,status:403};
  try{
    let query=access.supabase.from("leave_records").select("id,profile_id,leave_type,start_date,end_date,status,created_at").order("created_at",{ascending:false}).order("id").range((page-1)*25,(page-1)*25+25);
    if(id)query=query.eq("id",id);const result=await query;if(result.error||(id&&(result.data?.length??0)>1)||(id&&result.data?.some(value=>value.id!==id)))throw new Error("Leave unavailable");
    const rows=(result.data??[]).map(value=>leaveRecord(value));if(id&&!rows.length)return {ok:false as const,status:404};
    const names=new Map<string,string>(),directory=await operationsAccess("staff.view");
    if(directory.allowed&&rows.length){const profileIds=[...new Set(rows.map(record=>record.profileId))],profiles=await access.supabase.from("profiles").select("id,full_name").in("id",profileIds).limit(26);if(profiles.error||(profiles.data?.length??0)>25||profiles.data?.some(profile=>!profileIds.includes(profile.id)||typeof profile.full_name!=="string"))throw new Error("Leave identity unavailable");for(const profile of profiles.data??[])names.set(profile.id,profile.full_name.trim()||"Unnamed account");}
    return {ok:true as const,rows:rows.slice(0,25).map(record=>({...record,personName:names.get(record.profileId)??null})),hasMore:rows.length>25};
  }catch{return {ok:false as const,status:503};}
});
export const loadRecruitmentOpenings=cache(async(page=1,id?:string)=>{
  const access=await operationsAccess("hr.view");if(!access.allowed)return {ok:false as const,status:403};
  try{let query=access.supabase.from("recruitment_openings").select("id,title,status,employment_type,department_id,description,created_at").order("created_at",{ascending:false}).order("id").range((page-1)*25,(page-1)*25+25);if(id)query=query.eq("id",id);const result=await query;if(result.error||(id&&(result.data?.length??0)>1)||(id&&result.data?.some(value=>value.id!==id)))throw new Error("Recruitment unavailable");const rows=(result.data??[]).map(value=>recruitmentOpeningRecord(value));if(id&&!rows.length)return {ok:false as const,status:404};return {ok:true as const,rows:rows.slice(0,25),hasMore:rows.length>25};}catch{return {ok:false as const,status:503};}
});
export const loadRecruitmentApplicants=cache(async(openingId:string,page=1)=>{
  if(!/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(openingId))return {ok:false as const,status:404};
  const access=await operationsAccess("hr.manage");if(!access.allowed)return {ok:false as const,status:403};
  try{const result=await access.supabase.from("recruitment_applicants").select("id,opening_id,name,email,stage,created_at").eq("opening_id",openingId).order("created_at",{ascending:false}).order("id").range((page-1)*25,(page-1)*25+25);if(result.error)throw new Error("Applicants unavailable");const rows=(result.data??[]).map(value=>recruitmentApplicantRecord(value,openingId));return {ok:true as const,rows:rows.slice(0,25),hasMore:rows.length>25};}catch{return {ok:false as const,status:503};}
});
const resourceAccess=cache(async()=>{
  const [access,manage]=await Promise.all([operationsAccess("resources.view"),operationsAccess("resources.manage")]);
  if(!access.allowed||!access.user||!access.profile)throw new Error("Resource permission required");
  const actor:ResourceActor={id:access.user.id,departmentId:access.profile.department_id,relationship:access.profile.relationship_type,superAdmin:applicationRole(access.profile.role)==="super_admin",manage:manage.allowed,engagementCurrent:false};
  if(!actor.superAdmin&&actor.relationship==="contractor"){
    const engagements=await access.supabase.from("contractor_engagements").select("id,contractor_id,status,start_date,end_date").eq("contractor_id",actor.id).eq("status","active").order("created_at",{ascending:false}).limit(101);
    if(engagements.error||(engagements.data?.length??0)>100)throw new Error("Engagement cannot be verified");
    actor.engagementCurrent=hasCurrentEngagement(engagements.data??[],actor.id);
  }
  return {access,actor};
});
export const loadInternalResources=cache(async(page=1,id?:string,resourceType?:string)=>{
  try{
    const {access,actor}=await resourceAccess();const filter=resourceAudienceFilter(actor);
    let query=access.supabase.from("resources").select("id,title,resource_type,category,summary,content,audience,department_id,status,created_by,version_number,requires_acknowledgement,published_at,external_url").order("updated_at",{ascending:false}).order("id").range((page-1)*25,(page-1)*25+25);
    if(filter)query=query.or(filter);if(id)query=query.eq("id",id);if(resourceType)query=query.eq("resource_type",resourceType);const result=await query;if(result.error||(id&&(result.data?.length??0)>1))throw new Error("Resources unavailable");
    const rows=(result.data??[]).map(value=>{const record=resourceRecord(value,actor);if(id&&record.id!==id)throw new Error("Unexpected resource");return record;});
    if(id&&!rows.length)return {ok:false as const,status:404};return {ok:true as const,rows:rows.slice(0,25),hasMore:rows.length>25,canManage:actor.manage};
  }catch{return {ok:false as const,status:503};}
});
export async function loadResourceAcknowledgement(resourceId:string,version:number){
  try{
    const resource=await loadInternalResources(1,resourceId);if(!resource.ok||resource.rows[0].status!=="published"||resource.rows[0].version!==version)throw new Error("Resource version unavailable");
    const {access,actor}=await resourceAccess();const result=await access.supabase.from("resource_acknowledgements").select("profile_id,resource_id,version_number,acknowledged_at").eq("profile_id",actor.id).eq("resource_id",resourceId).eq("version_number",version).limit(2);
    if(result.error||(result.data?.length??0)>1)throw new Error("Acknowledgement unavailable");
    return {ok:true as const,record:result.data?.length?ownAcknowledgement(result.data[0],actor.id,resourceId,version):null};
  }catch{return {ok:false as const};}
}
const communicationAccess=cache(async(kind:"conversations"|"channels")=>{
  const access=await operationsAccess("communication.view");if(!access.allowed||!access.user)throw new Error("Communication permission required");
  if(applicationRole(access.profile?.role)!=="super_admin"&&!internalWorkingRelationship(access.profile?.relationship_type))throw new Error("Internal working context required");
  const table=kind==="conversations"?"conversation_members":"channel_members",key=kind==="conversations"?"conversation_id":"channel_id";
  const result=await access.supabase.from(table).select(`${key},profile_id,left_at`).eq("profile_id",access.user.id).is("left_at",null).order(key).limit(201);
  if(result.error||(result.data?.length??0)>200)throw new Error("Membership unavailable");return {access,ids:ownMembershipIds(result.data??[],access.user.id,key)};
});
export const loadInternalCommunications=cache(async(kind:"conversations"|"channels",page=1,id?:string)=>{
  try{
    const {access,ids}=await communicationAccess(kind);if(id&&!ids.includes(id))return {ok:false as const,status:404};
    if(!ids.length)return {ok:true as const,rows:[],hasMore:false};
    let query=access.supabase.from(kind).select(kind==="conversations"?"id,title,status,updated_at,project_id":"id,name,channel_type,is_private,is_archived,project_id,department_id").in("id",ids).order(kind==="conversations"?"updated_at":"name",{ascending:kind==="channels"}).order("id").range((page-1)*25,(page-1)*25+25);
    if(id)query=query.eq("id",id);const result=await query;if(result.error||(id&&(result.data?.length??0)>1))throw new Error("Communication unavailable");
    const projectIds=[...new Set((result.data??[]).map(record=>(record as unknown as {project_id:unknown}).project_id).filter((value):value is string=>typeof value==="string"))];
    const superAdmin=applicationRole(access.profile?.role)==="super_admin";let globalProjects=false,projects:string[]=[];
    if(projectIds.length&&!superAdmin){
      globalProjects=(await operationsAccess("projects.view")).allowed;
      if(!globalProjects){
        const assignments=await access.supabase.from("project_members").select("project_id,profile_id,left_at").eq("profile_id",access.user!.id).in("project_id",projectIds).is("left_at",null).limit(201);
        if(assignments.error||(assignments.data?.length??0)>200||assignments.data?.some(record=>record.profile_id!==access.user!.id||record.left_at!==null||!projectIds.includes(record.project_id)))throw new Error("Project assignment unavailable");
        projects=[...new Set((assignments.data??[]).map(record=>record.project_id))];
      }
    }
    if(result.data?.some(record=>!communicationScopeAllows(record,kind,access.profile?.department_id??null,projects,globalProjects,superAdmin)))throw new Error("Communication context unavailable");
    const rows=(result.data??[]).map(value=>{const record=kind==="conversations"?internalConversation(value,ids):internalChannel(value,ids);if(id&&record.id!==id)throw new Error("Unexpected communication record");return record;});
    if(id&&!rows.length)return {ok:false as const,status:404};return {ok:true as const,rows:rows.slice(0,25),hasMore:rows.length>25};
  }catch{return {ok:false as const,status:503};}
});
export async function loadInternalMessages(id:string,page=1){
  try{
    const thread=await loadInternalCommunications("conversations",1,id);if(!thread.ok)return thread;
    const {access}=await communicationAccess("conversations");const result=await access.supabase.from("messages").select("id,conversation_id,sender_id,body,message_type,created_at,edited_at,deleted_at").eq("conversation_id",id).eq("message_type","message").order("created_at",{ascending:false}).order("id",{ascending:false}).range((page-1)*50,(page-1)*50+50);
    if(result.error)throw new Error("Messages unavailable");const messages=(result.data??[]).map(value=>clientMessage(value,id,access.user!.id));
    return {ok:true as const,messages:messages.slice(0,50).reverse(),hasMore:messages.length>50};
  }catch{return {ok:false as const,status:503};}
}
