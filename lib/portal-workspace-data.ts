import {getPortalAccess,getClientOrganizationIds} from "@/lib/portal-access";
import {portalOwnerFilter,portalOwnsRecord,projectEnquiry,projectSupportCase,projectReviewContext,publicOrganization,type PortalOwnerColumn} from "@/lib/portal-workspace-policy";

async function ownedRows(table:"inquiries"|"support_cases"|"projects",column:PortalOwnerColumn,columns:string,page:number,id?:string){
  const access=await getPortalAccess();if(!access.allowed||!access.user)return {ok:false as const,status:401};
  try{
    const organizations=await getClientOrganizationIds(access.user.id);if(organizations.length>100)throw new Error("Scope too large");
    const scope={userId:access.user.id,organizations};
    let query=access.supabase.from(table).select(columns).or(portalOwnerFilter(scope,column)).order("created_at",{ascending:false}).order("id",{ascending:false}).range((page-1)*25,(page-1)*25+25);
    if(id)query=query.eq("id",id);
    const result=await query;
    if(result.error||(id&&(result.data?.length??0)>1)||result.data?.some(row=>!portalOwnsRecord(row,scope,column)||(id&&(row as unknown as {id:unknown}).id!==id)))return {ok:false as const,status:503};
    if(id&&!result.data?.length)return {ok:false as const,status:404};
    return {ok:true as const,rows:result.data??[]};
  }catch{return {ok:false as const,status:503};}
}
const enquiryColumns="id,submitted_by_profile_id,organization_id,business_name,service_interest,message,budget_range,timeline,client_facing_message,status,created_at";
const supportColumns="id,client_id,organization_id,title,description,client_facing_message,status,created_at,resolved_at";
export async function loadClientEnquiries(page=1,id?:string){
  const result=await ownedRows("inquiries","submitted_by_profile_id",enquiryColumns,page,id);if(!result.ok)return result;
  try{return {ok:true as const,rows:result.rows.slice(0,25).map(projectEnquiry),hasMore:result.rows.length>25};}catch{return {ok:false as const,status:503};}
}
export async function loadClientSupport(page=1,id?:string){
  const result=await ownedRows("support_cases","client_id",supportColumns,page,id);if(!result.ok)return result;
  try{return {ok:true as const,rows:result.rows.slice(0,25).map(projectSupportCase),hasMore:result.rows.length>25};}catch{return {ok:false as const,status:503};}
}
export async function loadDeliveryReview(id:string){
  const result=await ownedRows("projects","client_id","id,client_id,organization_id,title,status,client_status_message,created_at",1,id);if(!result.ok)return result;
  try{return {ok:true as const,project:projectReviewContext(result.rows[0])};}catch{return {ok:false as const,status:503};}
}
export async function loadClientOrganizations(id?:string){
  const access=await getPortalAccess();if(!access.allowed||!access.user)return {ok:false as const,status:401};
  try{
    const ids=await getClientOrganizationIds(access.user.id);if(id&&!ids.includes(id))return {ok:false as const,status:404};
    if(!ids.length)return {ok:true as const,rows:[]};
    let query=access.supabase.from("client_organizations").select("id,name,legal_name,country_code,website_url").in("id",ids).eq("status","active").order("name").limit(100);
    if(id)query=query.eq("id",id);
    const result=await query;
    if(result.error||result.data?.some(row=>!ids.includes(row.id)||(id&&row.id!==id)))return {ok:false as const,status:503};
    if(id&&!result.data?.length)return {ok:false as const,status:404};
    return {ok:true as const,rows:(result.data??[]).map(publicOrganization)};
  }catch{return {ok:false as const,status:503};}
}
export function portalDate(value:string|null){return value&&Number.isFinite(Date.parse(value))?new Intl.DateTimeFormat("en-GB",{dateStyle:"medium",timeZone:"UTC"}).format(new Date(value)):"Not recorded";}
