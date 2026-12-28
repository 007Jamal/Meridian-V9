import { requireAdminAccess } from "@/lib/admin-core";

export async function workspaceAccess(view:string,manage:string){
  const results=await Promise.all([requireAdminAccess(view),requireAdminAccess(manage)]);
  return {supabase:results[0].supabase,user:results[0].user,canRead:results.some(result=>result.allowed),canManage:results[1].allowed};
}
export const agreementColumns="id,agreement_number,title,version_label,status,issued_at,accepted_at,accepted_by,declined_at,document_file_id,proposal_id,project_id,client_id,organization_id,created_at,updated_at";
export const activationColumns="id,activation_status,profile_id,organization_id,agreement_id,proposal_id,project_id,reason,approved_at,approved_by,created_at,updated_at";
export const projectColumns="id,title,status,service_type,client_id,organization_id,primary_pm_id,backup_pm_id,lead_id,client_facing_status,client_status_message,internal_status_explanation,next_action,created_at,updated_at";
export function workspaceDate(value:string|null|undefined){
  if(!value||!Number.isFinite(Date.parse(value)))return "Not recorded";
  return new Intl.DateTimeFormat("en-GB",{dateStyle:"medium",timeZone:"UTC"}).format(new Date(value));
}
