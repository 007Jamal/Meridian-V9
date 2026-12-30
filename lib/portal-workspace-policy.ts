type Row=Record<string,unknown>;
const uuid=/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
function record(value:unknown):Row{if(!value||typeof value!=="object"||Array.isArray(value))throw new Error("Invalid workspace record");return value as Row;}
function text(row:Row,key:string){return typeof row[key]==="string"?(row[key] as string):null;}
function id(row:Row){const value=text(row,"id");if(!value||!uuid.test(value))throw new Error("Invalid workspace reference");return value;}
export type PortalScope={userId:string;organizations:string[]};
export type PortalOwnerColumn="submitted_by_profile_id"|"client_id";
export function portalOwnerFilter(scope:PortalScope,column:PortalOwnerColumn){
  if(!["submitted_by_profile_id","client_id"].includes(column)||!uuid.test(scope.userId)||scope.organizations.some(value=>!uuid.test(value)))throw new Error("Invalid workspace scope");
  const own=`and(organization_id.is.null,${column}.eq.${scope.userId})`;
  return scope.organizations.length?`${own},organization_id.in.(${[...new Set(scope.organizations)].join(",")})`:own;
}
export function portalOwnsRecord(value:unknown,scope:PortalScope,column:PortalOwnerColumn){
  const row=record(value);const organization=row.organization_id;
  if(!Object.hasOwn(row,"organization_id")||!Object.hasOwn(row,column))return false;
  return organization==null?row[column]===scope.userId:typeof organization==="string"&&scope.organizations.includes(organization);
}
export function portalPage(value:string|string[]|undefined){const n=typeof value==="string"?Number(value):1;return Number.isSafeInteger(n)&&n>0?Math.min(n,10000):1;}
function state(value:unknown){return typeof value==="string"?value.trim().toLowerCase().replace(/[\s-]+/g,"_"):"";}
export function supportFollowUpAllowed(value:unknown){return ["open","in_progress","waiting_for_client","waiting_on_client","escalated"].includes(state(value));}
export function prepareSupportFollowUp(value:{message:string}){const message=value.message.trim();if(message.length<10||message.length>2000)return {ok:false as const,error:"Use 10–2,000 characters to prepare a follow-up."};return {ok:true as const,draft:{message}};}
export function projectEnquiry(value:unknown){const row=record(value);const labels:Record<string,string>={new:"Received",submitted:"Received",under_review:"Under review",needs_information:"More information needed",awaiting_client:"Waiting for you",closed:"Closed",cancelled:"Closed"};return {id:id(row),businessName:text(row,"business_name"),service:text(row,"service_interest"),message:text(row,"message"),budget:text(row,"budget_range"),timeline:text(row,"timeline"),update:text(row,"client_facing_message"),status:labels[state(row.status)]||"Update pending",createdAt:text(row,"created_at")};}
export function projectSupportCase(value:unknown){const row=record(value);const normalized=state(row.status),labels:Record<string,string>={open:"Open",in_progress:"In progress",awaiting_client:"Waiting for you",waiting_for_client:"Waiting for you",waiting_on_client:"Waiting for you",escalated:"Under review",resolved:"Resolved",closed:"Closed",cancelled:"Closed"};return {id:id(row),title:text(row,"title")||"Support request",description:text(row,"description"),update:text(row,"client_facing_message"),status:labels[normalized]||"Update pending",followUpAllowed:supportFollowUpAllowed(normalized),createdAt:text(row,"created_at"),resolvedAt:text(row,"resolved_at")};}
export function clientProjectUpdate(value:unknown,projectId:string){const row=record(value),recordProjectId=text(row,"project_id"),title=text(row,"title"),body=text(row,"body"),visibility=state(row.visibility),createdAt=text(row,"created_at");if(!uuid.test(projectId)||recordProjectId!==projectId||!title?.trim()||title.trim().length>160||!body?.trim()||body.trim().length>5000||!(["client","public","client_visible"] as string[]).includes(visibility)||!createdAt||!Number.isFinite(Date.parse(createdAt)))throw new Error("Invalid client project update");return {id:id(row),title:title.trim(),body:body.trim(),createdAt};}
export function clientProjectChangeRequest(value:unknown,projectId:string){const row=record(value),recordProjectId=text(row,"project_id"),title=text(row,"title"),description=text(row,"description"),clientMessage=text(row,"client_facing_message"),createdAt=text(row,"created_at");if(!uuid.test(projectId)||recordProjectId!==projectId||!title?.trim()||title.trim().length>200||!description?.trim()||description.trim().length>8000||(clientMessage!==null&&clientMessage.length>2000)||!createdAt||!Number.isFinite(Date.parse(createdAt)))throw new Error("Invalid client project change request");const statuses:Record<string,string>={submitted:"Submitted",under_review:"Under review",needs_information:"More information needed",approved:"Approved",declined:"Declined",implemented:"Implemented",cancelled:"Cancelled"};return {id:id(row),title:title.trim(),description:description.trim(),clientMessage:clientMessage?.trim()||null,status:statuses[state(row.status)]??"Update pending",createdAt};}
export function isDeliveryReviewOpen(value:unknown){return state(value)==="ready_for_client_review";}
export function projectReviewContext(value:unknown){const row=record(value);return {id:id(row),title:text(row,"title")||"Your project",update:text(row,"client_status_message"),canReview:isDeliveryReviewOpen(row.status)};}
export function publicOrganization(value:unknown){const row=record(value);let website:string|null=null;try{const url=new URL(String(row.website_url));if(["https:","http:"].includes(url.protocol)&&!url.username&&!url.password)website=url.href;}catch{}return {id:id(row),name:text(row,"name")||"Organization",legalName:text(row,"legal_name"),country:text(row,"country_code"),website};}
export function prepareClientRequest(kind:"enquiry"|"support",input:{subject:string;message:string;business:string;budget:string;timeline:string;consent:boolean}){
  const subject=input.subject.trim(),message=input.message.trim();
  if(subject.length<3||subject.length>(kind==="enquiry"?120:160))return {ok:false as const,error:"Enter a short subject of at least 3 characters."};
  if(message.length<10||message.length>5000)return {ok:false as const,error:"Use 10–5,000 characters to describe your request."};
  if(input.business.trim().length>160||input.budget.trim().length>120||input.timeline.trim().length>120)return {ok:false as const,error:"Shorten the business, budget or timeline details."};
  if(kind==="enquiry"&&!input.consent)return {ok:false as const,error:"Review the privacy policy and terms before preparing your enquiry."};
  return {ok:true as const,draft:{subject,message,business:input.business.trim(),budget:input.budget.trim(),timeline:input.timeline.trim()}};
}
export function prepareDeliveryResponse(input:{decision:string;note:string;confirmed:boolean;reviewChecks?:{scope:boolean;deliverables:boolean;handoff:boolean;openItems:boolean}}){
  if(!["approve_delivery","request_changes"].includes(input.decision))return {ok:false as const,error:"Choose a response."};
  const note=input.note.trim();if(note.length>5000||(input.decision==="request_changes"&&note.length<10))return {ok:false as const,error:"Describe the requested changes in 10–5,000 characters."};
  if(input.decision==="approve_delivery"&&!input.confirmed)return {ok:false as const,error:"Confirm that you have reviewed the delivery before preparing approval."};
  if(input.decision==="approve_delivery"&&(!input.reviewChecks||Object.values(input.reviewChecks).some(value=>value!==true)))return {ok:false as const,error:"Review the agreed scope, deliverables, handoff and open items before preparing approval."};
  return {ok:true as const,draft:{decision:input.decision,note}};
}
