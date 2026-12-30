// Offline provider for the test-owned Next process only. Never loaded by app
// source, production scripts or the ordinary browser test server.
import { randomUUID } from "node:crypto";
import { invoiceId, invoiceHeader, invoiceDetail } from "../invoice-fixture.mjs";
if (process.env.MERIDIAN_OFFLINE_PROVIDER !== "1") throw new Error("Offline provider requires its test flag");
const provider = new URL(process.env.NEXT_PUBLIC_SUPABASE_URL).origin;
const original = globalThis.fetch;
const founderId = "00000000-0000-4000-8000-000000000001";
const clientId = "00000000-0000-4000-8000-000000000002";
const issuedId = "00000000-0000-4000-8000-000000000200";
const timestamp = "2026-01-01T00:00:00.000Z";
const founder = { id: founderId, email: "founder@example.invalid", role: "super_admin", full_name: "Test super administrator", employment_status: "active", suspended_at: null };
const client = { id: clientId, email: "client@example.invalid", username: "client_demo", role: "client", full_name: "Client Demo", employment_status: "active", suspended_at: null };
const clientWithoutPreferences = { ...client, id: "00000000-0000-4000-8000-000000000004", email: "other@example.invalid", username: "other_client" };
const delayedBadgeClient = { ...client, id: "00000000-0000-4000-8000-000000000006", email: "badge@example.invalid", username: "badge_client" };
const records = new Map([[issuedId, { id: issuedId, title: "Issued proposal", proposal_number: "OFFLINE-ISSUED", status: "issued", issued_at: timestamp, updated_at: timestamp, client_id: clientId, organization_id: null, deliverables: ["Existing terms"], exclusions: [], summary: "Issued summary", scope: "Original issued scope", currency: "NGN", total_amount: "1000.00", expires_at: null }], ["00000000-0000-4000-8000-000000000202", { id: "00000000-0000-4000-8000-000000000202", title: "Website proposal", proposal_number: "OFFLINE-CHANGES-1", status: "changes_requested", issued_at: timestamp, updated_at: timestamp, client_id: clientId, organization_id: null, deliverables: ["Existing launch plan"], exclusions: [], summary: "Current launch scope", scope: "Original schedule", currency: "NGN", total_amount: "2500.00", expires_at: null }]]);
const ref=number=>`00000000-0000-4000-8000-${String(number).padStart(12,"0")}`;
Object.assign(founder,{relationship_type:"internal",department_id:null});Object.assign(client,{relationship_type:"client",department_id:null});Object.assign(clientWithoutPreferences,{relationship_type:"client",department_id:null});
const operationsReader={id:ref(3),email:"reader@example.invalid",full_name:"Operations Reader",role:"staff",relationship_type:"employee",department_id:ref(3100),employment_status:"active",suspended_at:null};
const contractorReader={...operationsReader,id:ref(5),email:"contractor@example.invalid",full_name:"Contractor Reader",relationship_type:"contractor"};
const expiredContractor={...contractorReader,id:ref(7),full_name:"Expired Contractor",email:"expired-contractor@example.invalid"};
const people=[founder,client,clientWithoutPreferences,delayedBadgeClient,operationsReader,contractorReader,expiredContractor,...Array.from({length:22},(_,index)=>({...operationsReader,id:ref(3200+index),full_name:`Directory person ${String(index+1).padStart(2,"0")}`}))];
const employees=Array.from({length:28},(_,index)=>({id:ref(3300+index),profile_id:ref(3),employee_number:`EMP-${String(index+1).padStart(3,"0")}`,job_title:"Delivery specialist",employment_status:index===27?"pending":"active",start_date:"2026-01-01",end_date:null,created_at:timestamp,private_compensation:"HR-PAYROLL-SECRET"}));
const leaveRecords=[{id:ref(4600),profile_id:ref(3),leave_type:"annual",start_date:"2026-06-10",end_date:"2026-06-12",status:"pending",created_at:timestamp,reason:"LEAVE-PRIVATE-REASON-SECRET"},{id:ref(4601),profile_id:ref(3),leave_type:"medical",start_date:"2026-05-01",end_date:"2026-05-02",status:"approved",created_at:timestamp,reason:"MEDICAL-PRIVATE-REASON-SECRET"},{id:ref(4602),profile_id:ref(1),leave_type:"annual",start_date:"2026-06-10",end_date:"2026-06-12",status:"approved",created_at:timestamp,reason:"PM-LEAVE-PRIVATE-SECRET"}];
const recruitmentOpenings=[{id:ref(4700),title:"Delivery coordinator",status:"open",employment_type:"Full-time",department_id:ref(3100),description:"Coordinate client delivery reviews and internal handoffs.",created_at:timestamp,created_by:founderId,updated_at:timestamp}];
const recruitmentApplicants=[{id:ref(4710),opening_id:ref(4700),name:"Ruth Candidate",email:"ruth@example.invalid",stage:"screening",phone:"APPLICANT-PHONE-SECRET",notes:"APPLICANT-NOTES-SECRET",resume_media_file_id:ref(4711),created_at:timestamp,updated_at:timestamp}];
const currentEngagementStart=new Date(Date.now()-90*86400000).toISOString().slice(0,10), currentEngagementEnd=new Date(Date.now()+90*86400000).toISOString().slice(0,10);
const engagements=Array.from({length:28},(_,index)=>({id:ref(3400+index),contractor_id:ref(5),status:"active",scope_summary:"Project delivery engagement",start_date:currentEngagementStart,end_date:currentEngagementEnd,created_at:timestamp,agreed_amount:"CONTRACTOR-FINANCE-SECRET",agreement_document_id:"CONTRACTOR-FILE-SECRET"}));
engagements.push({id:ref(3490),contractor_id:ref(7),status:"active",scope_summary:"Ended engagement",start_date:new Date(Date.now()-180*86400000).toISOString().slice(0,10),end_date:new Date(Date.now()-90*86400000).toISOString().slice(0,10),created_at:timestamp});
const knowledge={id:ref(3500),title:"Staff operating guide",resource_type:"guide",category:"Operations",summary:"Staff resource summary",content:"Staff-only operating instructions.",audience:"staff",department_id:null,status:"published",created_by:founderId,version_number:2,requires_acknowledgement:true,published_at:timestamp,updated_at:timestamp,external_url:"https://example.invalid/guide",media_file_id:"RESOURCE-FILE-SECRET"};
const resources=[knowledge,{...knowledge,id:ref(3501),title:"Shared contractor playbook",audience:"staff_and_contractors",version_number:1,content:"Shared staff and contractor guidance."},{...knowledge,id:ref(3502),title:"Delivery department guide",audience:"department",department_id:ref(3100),content:"Delivery department instructions."},{...knowledge,id:ref(3503),title:"Other department resource",audience:"department",department_id:ref(3101),content:"OTHER-DEPARTMENT-RESOURCE-SECRET"},{...knowledge,id:ref(3504),title:"Founder resource",audience:"founder",content:"FOUNDER-RESOURCE-SECRET"},{...knowledge,id:ref(3505),title:"Unpublished preparation",status:"draft",content:"DRAFT-RESOURCE-SECRET"},{...knowledge,id:ref(3506),title:"Reader draft",status:"draft",created_by:ref(3),content:"OWN-DRAFT-RESOURCE-SECRET"},{...knowledge,id:ref(3507),title:"Unmapped restricted resource",audience:"finance_internal",content:"UNMAPPED-AUDIENCE-RESOURCE-SECRET"},{...knowledge,id:ref(3510),title:"Secure project handover training",resource_type:"training",summary:"Required handover and data-handling guidance.",requires_acknowledgement:true},...Array.from({length:25},(_,index)=>({...knowledge,id:ref(3520+index),title:`Published guide ${index+1}`,requires_acknowledgement:false}))];
const acknowledgements=[{profile_id:ref(3),resource_id:ref(3500),version_number:1,acknowledged_at:timestamp},{profile_id:ref(3),resource_id:ref(3501),version_number:1,acknowledged_at:timestamp}];
records.set(ref(201),{...records.get(issuedId),id:ref(201),title:"Accepted proposal",proposal_number:"OFFLINE-ACCEPTED",status:"accepted"});
const agreements=Array.from({length:28},(_,index)=>({id:ref(900+index),agreement_number:`OFFLINE-AGR-${index}`,title:index?`Agreement ${index}`:"Website delivery agreement",version_label:"1.0",status:index?"issued":"accepted",issued_at:timestamp,accepted_at:index?null:timestamp,accepted_by:index?null:clientId,declined_at:null,document_file_id:ref(980),proposal_id:ref(201),project_id:ref(950),client_id:clientId,organization_id:null,created_at:timestamp,updated_at:timestamp}));
const activation={id:ref(990),activation_status:"pending",reason:"Launch readiness review",agreement_id:ref(900),proposal_id:ref(201),project_id:ref(950),profile_id:clientId,organization_id:null,approved_at:null,approved_by:null,created_at:timestamp,updated_at:timestamp};
const project={id:ref(950),title:"Website delivery",status:"planning",service_type:"Website",client_id:clientId,organization_id:null,primary_pm_id:founderId,backup_pm_id:null,lead_id:founderId,client_facing_status:"Planning",client_status_message:"We are planning your delivery.",internal_status_explanation:"Internal delivery planning notes",next_action:"Confirm the kickoff date",created_at:timestamp,updated_at:timestamp};
const organizations=[{id:ref(1100),name:"Client Company",legal_name:"Client Company Ltd",status:"active",website_url:"https://example.invalid",country_code:"NG"},{id:ref(1101),name:"FOREIGN ORGANIZATION",legal_name:"PRIVATE LEGAL NAME",status:"active",website_url:null,country_code:"NG"}];
const memberships=[{organization_id:ref(1100),profile_id:clientId},{organization_id:ref(1101),profile_id:ref(4)}];
const meeting = {id:ref(2700),client_id:clientId,organization_id:null,project_id:ref(950),title:"Client delivery review",meeting_type:"project_review",status:" CONFIRMED ",starts_at:"2030-06-14T10:00:00Z",ends_at:"2030-06-14T11:00:00Z",timezone:"Africa/Lagos",provider:"meet",meeting_url:"https://meet.example.invalid/client-review",agenda:"Review the delivery checklist.",client_notes:"Please bring your feedback.",internal_notes:"MEETING-INTERNAL-SECRET",created_by:"MEETING-ACTOR-SECRET"};
const clientMeetings = [meeting,{...meeting,id:ref(2701),client_id:ref(4),organization_id:ref(1100),project_id:null,title:"Company handover",status:"completed"},
 {...meeting,id:ref(2702),organization_id:ref(1101),title:"REVOKED-MEETING-SECRET"},
 {...meeting,id:ref(2703),client_id:ref(4),project_id:null,title:"FOREIGN-MEETING-SECRET"},
 {...meeting,id:ref(2704),project_id:ref(965),title:"FOREIGN-PROJECT-MEETING-SECRET"},
 {...meeting,id:ref(2705),project_id:null,title:"Cancelled client call",status:"cancelled",meeting_url:"javascript:alert(1)"},
 ...Array.from({length:25},(_,index)=>({...meeting,id:ref(2720+index),title:`Account meeting ${index+1}`}))];
const sharedMinutes = {id:ref(2750),meeting_id:ref(2700),client_visible:true,status:"published",summary:"Approved client summary",decisions:"Proceed with the review",action_items:"Client to review delivery",next_steps:"Share feedback",discussion_points:"MINUTES-DISCUSSION-SECRET",approved_by:"MINUTES-ACTOR-SECRET",published_at:timestamp};
const referral = {id:ref(2800),referrer_id:clientId,referred_project_id:ref(965),amount:"9007199254740993.01",status:" PAID ",created_at:timestamp,paid_at:timestamp,internal:"REFERRAL-INTERNAL-SECRET"};
const clientReferrals = [referral,{...referral,id:ref(2801),referrer_id:ref(4),internal:"FOREIGN-REFERRAL-SECRET"},...Array.from({length:27},(_,index)=>({...referral,id:ref(2820+index),status:"pending",paid_at:null}))];
const conversation = { id: ref(1700), conversation_type: "project", project_id: ref(950), client_organization_id: null, title: "Website project conversation", status: "open", updated_at: timestamp, priority: "THREAD-ROUTING-SECRET", created_by: "THREAD-ACTOR-SECRET" };
const clientConversations = [conversation,
 {...conversation,id:ref(1701),conversation_type:"support",project_id:null,client_organization_id:ref(1100),title:"Resolved company question",status:"closed"},
 {...conversation,id:ref(1702),client_organization_id:ref(1101),title:"REVOKED-ORG-THREAD-SECRET"},
 {...conversation,id:ref(1703),conversation_type:"internal_dm",project_id:null,title:"INTERNAL-THREAD-SECRET"},
 {...conversation,id:ref(1704),title:"LEFT-THREAD-SECRET"},
 {...conversation,id:ref(1705),project_id:ref(965),title:"FOREIGN-PROJECT-THREAD-SECRET"},
 {...conversation,id:ref(1706),conversation_type:"support",project_id:null,title:"Support awaiting update",status:"internal_finance_route"},
 ...Array.from({length:25},(_,index)=>({...conversation,id:ref(1720+index),conversation_type:"support",project_id:null,title:`Account conversation ${index+1}`}))];
const conversationMembers = [...clientConversations.map(value=>({conversation_id:value.id,profile_id:clientId,left_at:value.id===ref(1704)?timestamp:null})), ...[1797,1798,1799].map(value=>({conversation_id:ref(value),profile_id:clientId,left_at:null}))];
const threadMessages = Array.from({length:53},(_,index)=>({id:ref(2000+index),conversation_id:ref(1700),sender_id:index%2?clientId:founderId,body:index===51?"DELETED-CONTENT-SECRET":index===52?"Latest project reply":index===0?"Earliest project note":`Client thread note ${index+1}`,message_type:"message",deleted_at:index===51?timestamp:null,edited_at:index===50?timestamp:null,created_at:new Date(Date.parse(timestamp)+index*60000).toISOString(),parent_message_id:"MESSAGE-PARENT-SECRET"}));
threadMessages.push({...threadMessages[0],id:ref(2200),message_type:"internal_note",body:"INTERNAL-MESSAGE-SECRET"});
const operationsThread={id:ref(3600),title:"Delivery team conversation",conversation_type:"internal_dm",project_id:null,client_organization_id:null,status:"open",updated_at:timestamp,priority:"COMM-ROUTING-SECRET"};
const operationsThreads=[operationsThread,{...operationsThread,id:ref(3601),title:"LEFT-OPERATIONS-THREAD-SECRET"},{...operationsThread,id:ref(3602),title:"PRIVATE-DM-SECRET"},{...operationsThread,id:ref(3603),title:"Completed planning discussion",status:"closed"},{...operationsThread,id:ref(3604),title:"Support handover discussion"},...Array.from({length:25},(_,index)=>({...operationsThread,id:ref(3620+index),title:`Team discussion ${index+1}`}))];
clientConversations.push(...operationsThreads);
conversationMembers.push(...operationsThreads.filter(value=>value.id!==ref(3602)).map(value=>({conversation_id:value.id,profile_id:ref(3),left_at:value.id===ref(3601)?timestamp:null})),{conversation_id:ref(3600),profile_id:founderId,left_at:null},...[3697,3698,3699].map(value=>({conversation_id:ref(value),profile_id:ref(3),left_at:null})));
conversationMembers.push({conversation_id:ref(3600),profile_id:ref(5),left_at:null});
conversationMembers.push(...[3695,3696].map(value=>({conversation_id:ref(value),profile_id:ref(3),left_at:null})));
threadMessages.push(...Array.from({length:52},(_,index)=>({id:ref(3700+index),conversation_id:ref(3600),sender_id:index%2?ref(3):founderId,message_type:"message",body:index===50?"INTERNAL-DELETED-SECRET":index===51?"Delivery team latest note":index===0?"Internal earliest note":`Internal participant note ${index+1}`,created_at:new Date(Date.parse(timestamp)+index*60000).toISOString(),edited_at:null,deleted_at:index===50?timestamp:null})));
const channels=[{id:ref(3800),name:"Delivery channel",channel_type:"department",is_private:true,is_archived:false,created_by:"CHANNEL-ACTOR-SECRET"},{id:ref(3801),name:"PRIVATE-CHANNEL-SECRET",channel_type:"private",is_private:true,is_archived:false},{id:ref(3802),name:"LEFT-CHANNEL-SECRET",channel_type:"private",is_private:true,is_archived:false},{id:ref(3803),name:"Archived planning channel",channel_type:"department",is_private:true,is_archived:true},{id:ref(3804),name:"General operations",channel_type:"company",is_private:false,is_archived:false},...Array.from({length:25},(_,index)=>({id:ref(3820+index),name:`Team channel ${index+1}`,channel_type:"group",is_private:true,is_archived:false}))];
const channelMembers=[...channels.filter(value=>value.id!==ref(3801)).map(value=>({channel_id:value.id,profile_id:ref(3),left_at:value.id===ref(3802)?timestamp:null})),{channel_id:ref(3800),profile_id:founderId,left_at:null},{channel_id:ref(3899),profile_id:ref(3),left_at:null}];
channels.forEach(value=>{value.project_id=null;value.department_id=null;});
channelMembers.push(...[3897,3898].map(value=>({channel_id:ref(value),profile_id:ref(3),left_at:null})));
const notification = {id:ref(1800),recipient_id:clientId,notification_type:"project_update",title:"Project update",body:"Your delivery plan has been updated.",priority:"important",action_url:`/portal/projects/${ref(950)}?next=https://other.invalid/`,read_at:timestamp,dismissed_at:null,created_at:timestamp,related_entity_id:"NOTIFICATION-ENTITY-SECRET"};
const exhaustedAttemptNotification = {...notification,id:ref(1807),recipient_id:founderId,title:"Retry exhausted fixture",priority:"normal"};
const recentRetryNotification = {...notification,id:ref(1810),recipient_id:founderId,title:"Backoff delay fixture",priority:"normal"};
const notificationDeliveries = [{id:ref(1806),notification_id:notification.id,channel:"email",status:"pending",attempt_count:0,created_at:timestamp,last_attempt_at:null},{id:ref(1808),notification_id:exhaustedAttemptNotification.id,channel:"email",status:"pending",attempt_count:4,created_at:timestamp,last_attempt_at:"2020-01-01T00:00:00.000Z",provider_message_id:"DELIVERY-PROVIDER-SECRET",error_message:"DELIVERY-ERROR-SECRET",metadata:{private:"DELIVERY-METADATA-SECRET"}},{id:ref(1811),notification_id:recentRetryNotification.id,channel:"email",status:"pending",attempt_count:1,created_at:timestamp,last_attempt_at:new Date().toISOString(),recipient_email:"DELIVERY-EMAIL-SECRET"},{id:ref(1812),notification_id:exhaustedAttemptNotification.id,channel:"email",status:"processing",attempt_count:2,created_at:timestamp,last_attempt_at:"2020-01-01T00:00:00.000Z"}];
const adminNotification={...notification,id:ref(4100),recipient_id:clientId,title:"Admin delivery update",body:"Recorded update for a project delivery.",related_entity_id:"ADMIN-NOTIFICATION-PRIVATE-ENTITY"};
const adminAuditEvent={id:ref(4101),action:"project.updated",target_table:"projects",target_id:ref(950),summary:"A project delivery field was updated.",created_at:timestamp,before_state:{secret:"AUDIT-BEFORE-SECRET"},after_state:{secret:"AUDIT-AFTER-SECRET"},ip_address:"AUDIT-IP-SECRET",session_id:"AUDIT-SESSION-SECRET"};
const adminPermission={key:"projects.edit",name:"Edit projects",domain:"projects",description:"Update project delivery details.",is_sensitive:false,internal:"PERMISSION-PRIVATE-SECRET"};
const adminGrant={id:ref(4102),user_id:clientId,permission_key:"projects.edit",grant_type:"temporary",scope_type:"project",scope_id:ref(950),starts_at:timestamp,expires_at:null,revoked_at:null,reason:"Assigned delivery support.",created_at:timestamp,internal:"GRANT-PRIVATE-SECRET"};
const financePayment={id:ref(880),amount:"9007199254740993.01",currency:"NGN",status:"success",provider:"paystack",provider_reference:"FINANCE-REFERENCE-SECRET",paid_at:timestamp,created_at:timestamp};
const adminRefund={id:ref(883),payment_id:financePayment.id,amount:"2500.00",currency:"NGN",status:"pending_approval",reason:"Duplicate charge review",created_at:timestamp,approved_at:null,processed_at:null,requested_by:"REFUND-REQUESTER-SECRET",approved_by:"REFUND-APPROVER-SECRET",provider_reference:"REFUND-PROVIDER-SECRET"};
const clientNotifications = [notification,exhaustedAttemptNotification,recentRetryNotification, {...notification,id:ref(1804),recipient_id:delayedBadgeClient.id,title:"Delayed badge fixture",read_at:null},
 {...notification,id:ref(1801),title:"Action needed",priority:"urgent",body:"Review your account update.",action_url:"javascript:alert(1)",read_at:null},
 {...notification,id:ref(1802),recipient_id:ref(4),title:"FOREIGN-NOTIFICATION-SECRET",read_at:null},
 {...notification,id:ref(1803),dismissed_at:timestamp,title:"DISMISSED-NOTIFICATION-SECRET"},
 ...Array.from({length:26},(_,index)=>({...notification,id:ref(1820+index),title:`Account update ${index+1}`,read_at:null,action_url:null}))];
const sharedDocument = { id: ref(1400), owner_profile_id: clientId, client_organization_id: null, project_id: null, title: "Account handover", description: "Shared handover details.", document_number: "MS-HO-OFFLINE", document_type: "handover", version_number: 2, visibility: "client", status: "active", issued_at: timestamp, created_at: timestamp, expires_at: null, storage_path: "DOCUMENT-STORAGE-SECRET", metadata: { internal: "DOCUMENT-METADATA-SECRET" }, created_by: founderId };
const clientDocuments = [sharedDocument,
 {...sharedDocument, id: ref(1401), owner_profile_id: founderId, project_id: ref(950), title: "Project shared scope"},
 {...sharedDocument, id: ref(1402), owner_profile_id: founderId, client_organization_id: ref(1100), title: "Company shared document"},
 {...sharedDocument, id: ref(1403), owner_profile_id: ref(4), title: "FOREIGN DOCUMENT"},
 {...sharedDocument, id: ref(1404), client_organization_id: ref(1101), project_id: ref(950), title: "REVOKED ORGANIZATION DOCUMENT"},
 {...sharedDocument, id: ref(1405), visibility: "internal", title: "INTERNAL DOCUMENT SECRET"},
 {...sharedDocument, id: ref(1406), status: "draft", title: "DRAFT DOCUMENT SECRET"},
 ...Array.from({length:25},(_,index)=>({...sharedDocument,id:ref(1420+index),title:`Shared file ${index+1}`}))];
const clientBookings = [{id:ref(1500),client_id:clientId,type:"consultation",status:"confirmed",availability_id:ref(1600),created_at:timestamp,notes:"BOOKING-NOTES-SECRET",paystack_reference:"BOOKING-REFERENCE-SECRET",submitter_ip:"BOOKING-IP-SECRET"},
 {id:ref(1501),client_id:clientId,type:"project_review",status:"pending",availability_id:ref(1601),created_at:timestamp},
 {id:ref(1502),client_id:null,email:client.email,type:"GUEST BOOKING SECRET",status:"pending",availability_id:null,created_at:timestamp},
 {id:ref(1503),client_id:ref(4),email:client.email,type:"FOREIGN BOOKING SECRET",status:"pending",availability_id:null,created_at:timestamp},
 ...Array.from({length:26},(_,index)=>({id:ref(1520+index),client_id:clientId,type:"consultation",status:"requested",availability_id:null,created_at:timestamp}))];
const clientEnquiries=[
 {id:ref(1200),submitted_by_profile_id:clientId,organization_id:null,service_interest:"Account website enquiry",message:"We need a client booking website.",business_name:"Client Company",budget_range:"To discuss",timeline:"Next quarter",status:"new",client_facing_message:"We are reviewing your website request.",created_at:timestamp,internal_explanation:"ENQUIRY-PRIVATE-SECRET",reviewed_by:founderId,submitter_ip:"PRIVATE-IP"},
 {id:ref(1201),submitted_by_profile_id:ref(4),organization_id:ref(1100),service_interest:"Shared organization enquiry",message:"Our company needs a new portal.",status:"under_review",client_facing_message:null,created_at:timestamp},
 {id:ref(1202),submitted_by_profile_id:ref(4),organization_id:null,email:client.email,service_interest:"FOREIGN MATCHING EMAIL",message:"FOREIGN-ENQUIRY-SECRET",status:"new",created_at:timestamp},
 {id:ref(1203),submitted_by_profile_id:clientId,organization_id:ref(1101),service_interest:"REVOKED ORGANIZATION ENQUIRY",message:"FOREIGN-ORGANIZATION-SECRET",status:"new",created_at:timestamp},
 ...Array.from({length:26},(_,index)=>({id:ref(1220+index),submitted_by_profile_id:clientId,organization_id:null,service_interest:`Personal request ${index+1}`,message:"An additional account enquiry.",status:"new",created_at:timestamp})),
];
const clientSupport=[{id:ref(1300),client_id:clientId,organization_id:null,title:"Delivery question",description:"Please clarify the review process.",client_facing_message:"Meridian has received your question.",status:"open",created_at:timestamp,resolved_at:null,internal_notes:"SUPPORT-PRIVATE-SECRET",priority:"INTERNAL-TRIAGE",conversation_id:ref(1399)},
 {id:ref(1301),client_id:ref(4),organization_id:null,title:"FOREIGN SUPPORT",description:"FOREIGN-SUPPORT-SECRET",status:"open",created_at:timestamp},
 {id:ref(1302),client_id:ref(4),organization_id:ref(1100),title:"Company support",description:"A shared company question.",status:"open",created_at:timestamp},
 {id:ref(1303),client_id:clientId,organization_id:ref(1101),title:"REVOKED SUPPORT",status:"open",created_at:timestamp},
 {id:ref(1304),client_id:clientId,organization_id:null,title:"Closed support case",description:"A completed support request.",status:"closed",priority:"normal",created_at:timestamp,resolved_at:timestamp}];
const inquiries = Array.from({ length: 28 }, (_, index) => ({
  id: `00000000-0000-4000-8000-${String(300 + index).padStart(12, "0")}`,
  name: index ? `Contact ${index}` : "Guest contact", email: client.email,
  business_name: index ? `Request ${index}` : "Guest business", service_interest: "Website",
  message: "Build a booking website.", status: "new", created_at: timestamp,
  updated_at: timestamp, budget_range: "Discuss budget", timeline: "Next quarter",
  project_urgency: null, preferred_contact_method: "email", company_size: null,
  tech_stack: null, next_action: "Prepare a scope discussion", reason_code: null,
  client_facing_message: "We are reviewing your request.", internal_explanation: "Internal verification note",
  reviewed_at: null, submitted_by_profile_id: null, organization_id: null,
  converted_to_project_id: null, privacy_accepted_at: timestamp, terms_accepted_at: timestamp,
}));
function response(data, status = 200) { return new Response(JSON.stringify(data), { status, headers: { "Content-Type": "application/json" } }); }
function communicationPage(rows, params) {
  const sorted = [...rows].sort((a,b) => {
    for (const part of (params.get("order") || "").split(",")) {
      const [key,direction] = part.split("."); const order = String(a[key]??"").localeCompare(String(b[key]??""));
      if (order) return direction === "desc" ? -order : order;
    }
    return 0;
  });
  const offset=Number(params.get("offset")??0),limit=Number(params.get("limit")??100);
  return sorted.filter(row=>match(row,params)).slice(offset,offset+limit);
}
function match(row, params) {
  for (const [key, value] of params) {
    if(key==="or"){
      if (value.includes("attempt_count.eq.")) {
        const clauses=value.match(/and\(attempt_count\.eq\.\d+,last_attempt_at\.(?:is\.null|lt\.[^)]+)\)/g)??[];
        const eligible=clauses.some(clause=>{
          const attempts=Number(clause.match(/attempt_count\.eq\.(\d+)/)?.[1]);
          if(row.attempt_count!==attempts)return false;
          if(clause.includes("last_attempt_at.is.null"))return row.last_attempt_at==null;
          const cutoff=Date.parse(clause.match(/last_attempt_at\.lt\.([^)]+)/)?.[1]??"");
          return row.last_attempt_at!=null&&Number.isFinite(cutoff)&&Date.parse(row.last_attempt_at)<cutoff;
        });
        if(!eligible)return false;
        continue;
      }
      if(value.includes("audience.in.")){
        const audiences=value.match(/audience\.in\.\(([^)]+)\)/)?.[1].split(",")??[], department=value.match(/department_id\.eq\.([0-9a-f-]+)/)?.[1],creator=value.match(/created_by\.eq\.([0-9a-f-]+)/)?.[1];
        if(!((audiences.includes(row.audience)||(row.audience==="department"&&department&&row.department_id===department))&&(row.status==="published"||(row.status==="draft"&&creator&&row.created_by===creator))&&(row.department_id===null||row.department_id===department)))return false;
        continue;
      }
      if (value.includes("project_id.is.null") && value.includes("client_id.eq.") && value.includes("organization_id.is.null")) {
        const owner=value.match(/client_id\.eq\.([0-9a-f-]+)/i)?.[1], orgs=value.match(/organization_id\.in\.\(([^)]+)\)/i)?.[1].split(",")??[], projects=value.match(/project_id\.in\.\(([^)]+)\)/i)?.[1].split(",")??[];
        if (!(((row.organization_id===null&&row.client_id===owner)||orgs.includes(row.organization_id))&&(row.project_id===null||projects.includes(row.project_id)))) return false;
        continue;
      }
      if (value.includes("client_organization_id.is.null") && !value.includes("owner_profile_id.eq.")) {
        const orgs=value.match(/client_organization_id\.in\.\(([^)]+)\)/i)?.[1].split(",")??[], projects=value.match(/project_id\.in\.\(([^)]+)\)/i)?.[1].split(",")??[];
        if (!((row.client_organization_id===null||orgs.includes(row.client_organization_id))&&(row.project_id===null||projects.includes(row.project_id)))) return false;
        continue;
      }
      if (value.includes("owner_profile_id.eq.")) {
        const owner = value.match(/owner_profile_id\.eq\.([0-9a-f-]+)/i)?.[1];
        const orgs = value.match(/client_organization_id\.in\.\(([^)]+)\)/i)?.[1].split(",") ?? [];
        const projects = value.match(/project_id\.in\.\(([^)]+)\)/i)?.[1].split(",") ?? [];
        if (!((row.client_organization_id == null && (row.owner_profile_id === owner || projects.includes(row.project_id))) || orgs.includes(row.client_organization_id))) return false;
        continue;
      }
      const owner=value.match(/(submitted_by_profile_id|client_id)\.eq\.([0-9a-f-]+)/i);
      const organizations=value.match(/organization_id\.in\.\(([^)]+)\)/i)?.[1].split(",")??[];
      if(!owner||!((row.organization_id==null&&row[owner[1]]===owner[2])||organizations.includes(row.organization_id)))return false;
    }
    if (value.startsWith("eq.") && String(row[key]) !== value.slice(3)) return false;
    if (value.startsWith("lt.") && !(Date.parse(String(row[key] ?? "")) < Date.parse(value.slice(3)))) return false;
    if (value === "is.null" && row[key] != null) return false;
    if(value.startsWith("in.(")&&!value.slice(4,-1).split(",").includes(String(row[key])))return false;
    if (value.startsWith("ilike.")) {
      const text = value.slice(6).replace(/^%|%$/g, "").replace(/\\(.)/g, "$1").toLowerCase();
      if (!String(row[key] ?? "").toLowerCase().includes(text)) return false;
    }
  }
  return true;
}
globalThis.fetch = async (input, init) => {
  const request = new Request(input, init);
  const url = new URL(request.url);
  if (url.origin === "https://api.resend.com" && url.pathname === "/emails") return response({message:"Provider rate limit fixture"},429);
  if (url.origin !== provider) {
    if (["localhost", "127.0.0.1"].includes(url.hostname)) return original(input, init);
    throw new Error("External request blocked by offline provider");
  }
  if (url.pathname === "/auth/v1/user") {
    let actor;
    try { const id = JSON.parse(Buffer.from(request.headers.get("authorization").split(".")[1], "base64url")).sub; actor=people.find(value=>value.id===id); } catch {}
    if(!actor)return response({message:"Unknown offline actor"},401);
    return response({ id: actor.id, aud: "authenticated", role: "authenticated", email: actor.email, app_metadata: {}, user_metadata: {} });
  }
  if (["/auth/v1/token", "/auth/v1/verify"].includes(url.pathname)) {
    const encode = value => Buffer.from(JSON.stringify(value)).toString("base64url");
    const exp = Math.floor(Date.now() / 1000) + 3600;
    const token = `${encode({ alg: "HS256", typ: "JWT" })}.${encode({ sub: founderId, role: "authenticated", aud: "authenticated", exp, iat: exp - 3600 })}.b2ZmbGluZQ`;
    return response({ access_token: token, refresh_token: "offline-refreshed", token_type: "bearer", expires_in: 3600, user: { id: founderId, email: founder.email, app_metadata: {}, user_metadata: {} } });
  }
  const overviewCountTables = new Map([
    ["/rest/v1/projects", 28], ["/rest/v1/profiles", people.length], ["/rest/v1/inquiries", inquiries.length],
    ["/rest/v1/invoices", 3], ["/rest/v1/support_cases", clientSupport.length], ["/rest/v1/permission_requests", 2],
  ]);
  if ((request.method === "HEAD" || request.headers.get("prefer")?.includes("count=exact")) && overviewCountTables.has(url.pathname)) {
    return new Response(null, { headers: { "content-range": `0-0/${overviewCountTables.get(url.pathname)}` } });
  }
  if (url.pathname === "/rest/v1/profiles") {
    if(url.searchParams.get("offset")==="50")return response({message:"Offline directory unavailable"},503);
    const rows = url.searchParams.get("role") === "eq.client" ? [client] : communicationPage(people,url.searchParams);
    return response(request.headers.get("accept")?.includes("object+json") ? rows[0] ?? null : rows);
  }
  if(url.pathname==="/rest/v1/role_permissions")return response(communicationPage([
    ...["staff.view","communication.view","resources.view","finance.view"].map(permission_key=>({role_key:"staff",permission_key})),
    {role_key:"super_admin",permission_key:"ai.view"},{role_key:"super_admin",permission_key:"permissions.manage"},{role_key:"super_admin",permission_key:"projects.manage"},{role_key:"super_admin",permission_key:"audit.view"},{role_key:"super_admin",permission_key:"notifications.manage"},{role_key:"super_admin",permission_key:"settings.manage"},{role_key:"super_admin",permission_key:"content.view"},{role_key:"super_admin",permission_key:"hr.view"},{role_key:"super_admin",permission_key:"hr.manage"},{role_key:"super_admin",permission_key:"staff.view"},{role_key:"super_admin",permission_key:"content.manage"},{role_key:"super_admin",permission_key:"clients.view"},{role_key:"super_admin",permission_key:"finance.manage"},{role_key:"super_admin",permission_key:"bookings.manage"},
  ],url.searchParams));
  if(url.pathname==="/rest/v1/blog_posts"){
    if(url.searchParams.has("status")||url.searchParams.get("offset")==="50")return response({message:"Offline published blog unavailable"},503);
    return response(communicationPage([{id:ref(4400),title:"Planning a useful client portal",slug:"planning-a-useful-client-portal",status:"draft",published_at:null,updated_at:timestamp,body:"BLOG-PRIVATE-BODY-SECRET"}],url.searchParams));
  }
  if(url.pathname==="/rest/v1/portfolio_projects"){
    if(url.searchParams.has("status")||url.searchParams.get("offset")==="50")return response({message:"Offline public portfolio unavailable"},503);
    return response(communicationPage([{id:ref(4401),title:"Clinic booking concept",slug:"clinic-booking-concept",status:"draft",project_type:"concept",display_order:1,client_name:"PORTFOLIO-PRIVATE-CLIENT-SECRET"}],url.searchParams));
  }
  if(url.pathname==="/rest/v1/permission_requests"){
    const id=url.searchParams.get("id")?.slice(3);
    const records=[
      {id:ref(4200),requester_id:clientId,permission_key:"projects.edit",request_type:"temporary",scope_type:"project",scope_id:ref(950),reason:"Need to update project delivery dates for this assignment.",status:"pending",requested_starts_at:timestamp,requested_expires_at:null,current_approver_id:founderId,resolved_at:null,resolution_note:null,private:"PERMISSION-REQUEST-PRIVATE-SECRET"},
      {id:ref(4201),requester_id:founderId,permission_key:"finance.manage",request_type:"temporary",scope_type:"global",scope_id:null,reason:"Need temporary finance access to review a task.",status:"pending",requested_starts_at:timestamp,requested_expires_at:null,current_approver_id:founderId,resolved_at:null,resolution_note:null},
    ];
    return response(communicationPage(records.filter(record=>!id||record.id===id),url.searchParams));
  }
  if(url.pathname==="/rest/v1/permission_grants")return response(communicationPage(url.searchParams.has("id")?(url.searchParams.get("id")==="eq."+adminGrant.id?[adminGrant]:[]):[adminGrant],url.searchParams));
  if(url.pathname==="/rest/v1/permissions")return response(communicationPage(url.searchParams.has("key")?(url.searchParams.get("key")==="eq."+adminPermission.key?[adminPermission]:[]):[adminPermission],url.searchParams));
  if(url.pathname==="/rest/v1/audit_log")return response(communicationPage(url.searchParams.has("id")?(url.searchParams.get("id")==="eq."+adminAuditEvent.id?[adminAuditEvent]:[]):[adminAuditEvent],url.searchParams));
  if(url.pathname==="/rest/v1/site_settings"){
    if(url.searchParams.get("offset")==="50")return response({message:"Offline settings unavailable"},503);
    return response(communicationPage([{key:"ai.provider",updated_at:timestamp,value:"SETTING-VALUE-SECRET"},{key:"mailer.api_key",updated_at:null,value:"MAILER-SECRET-VALUE"}],url.searchParams));
  }
  if(url.pathname==="/rest/v1/seo_metadata"){
    if(url.searchParams.get("offset")==="50")return response({message:"Offline SEO metadata unavailable"},503);
    return response(communicationPage([{id:ref(4300),path:"/services/custom-software-development",entity_type:"service",title:"Custom software development",description:"Software shaped around specific business workflows.",canonical_url:"https://www.meridiansolutions.agency/services/custom-software-development",robots_index:true,robots_follow:true,updated_at:timestamp,private_notes:"SEO-METADATA-PRIVATE-SECRET"}],url.searchParams));
  }
  if(url.pathname==="/rest/v1/seo_redirects"){
    return response(communicationPage(url.searchParams.get("offset")==="50"?[]:[{id:ref(4301),source_path:"/legacy-services",destination_path:"/services",status_code:301,is_active:false,reason:"Historical route review",updated_at:timestamp,private_notes:"SEO-REDIRECT-PRIVATE-SECRET"}],url.searchParams));
  }
  if(url.pathname==="/rest/v1/faqs"){
    if(url.searchParams.get("offset")==="50")return response({message:"Offline FAQ register unavailable"},503);
    return response(communicationPage([{id:ref(4402),question:"How do project reviews work?",category:"Delivery",status:"draft",featured:false,display_order:2,updated_at:timestamp,internal_notes:"FAQ-PRIVATE-SECRET"}],url.searchParams));
  }
  if(url.pathname==="/rest/v1/services"){
    if(url.searchParams.get("offset")==="50")return response({message:"Offline service register unavailable"},503);
    return response(communicationPage([{id:ref(4403),name:"Custom workflow systems",slug:"custom-workflow-systems",is_active:true,is_coming_soon:false,order_index:1,internal_cost:"SERVICE-PRIVATE-SECRET"}],url.searchParams));
  }
  if(url.pathname==="/rest/v1/testimonials"){
    if(url.searchParams.get("offset")==="50")return response({message:"Offline testimonial register unavailable"},503);
    return response(communicationPage([{id:ref(4404),client_name:"A client",status:"draft",created_at:timestamp,consent_reference:"TESTIMONIAL-CONSENT-SECRET"}],url.searchParams));
  }
  if(url.pathname==="/rest/v1/team_profiles"){
    if(url.searchParams.get("offset")==="50")return response({message:"Offline team register unavailable"},503);
    return response(communicationPage([{id:ref(4405),name:"Ada Example",title:"Product Designer",is_published:false,hr_note:"TEAM-HR-PRIVATE-SECRET"}],url.searchParams));
  }
  if(url.pathname==="/rest/v1/employee_records"||url.pathname==="/rest/v1/contractor_engagements"){
    if(url.searchParams.get("offset")==="50")return response({message:"Offline HR unavailable"},503);
    return response(communicationPage(url.pathname.endsWith("employee_records")?employees:engagements,url.searchParams));
  }
  if(url.pathname==="/rest/v1/leave_records")return response(communicationPage(leaveRecords,url.searchParams));
  if(url.pathname==="/rest/v1/recruitment_openings")return response(communicationPage(recruitmentOpenings,url.searchParams));
  if(url.pathname==="/rest/v1/recruitment_applicants")return response(communicationPage(recruitmentApplicants,url.searchParams));
  if(url.pathname==="/rest/v1/resources"){
    if(url.searchParams.get("offset")==="50"||url.searchParams.get("id")==="eq."+ref(3598))return response({message:"Offline resource unavailable"},503);
    if(url.searchParams.get("id")==="eq."+ref(3599))return response([{...resources[4],id:ref(3599)}]);
    return response(communicationPage(resources,url.searchParams));
  }
  if(url.pathname==="/rest/v1/resource_acknowledgements"){
    if(url.searchParams.get("resource_id")==="eq."+ref(3502))return response({message:"Offline acknowledgement unavailable"},503);
    return response(communicationPage(acknowledgements,url.searchParams));
  }
  if(url.pathname==="/rest/v1/channel_members")return response(communicationPage(channelMembers,url.searchParams));
  if(url.pathname==="/rest/v1/channels"){
    if(url.searchParams.get("offset")==="50")return response({message:"Offline channels unavailable"},503);
    if(url.searchParams.getAll("id").includes("eq."+ref(3899)))return response([channels[1]]);
    for(const [reference,department] of [[3897,3100],[3898,3101]])if(url.searchParams.getAll("id").includes("eq."+ref(reference)))return response([{...channels[0],id:ref(reference),department_id:ref(department)}]);
    return response(communicationPage(channels,url.searchParams));
  }
  if (url.pathname === "/rest/v1/client_organizations") return response(organizations.filter(row=>match(row,url.searchParams)));
  if (url.pathname === "/rest/v1/client_organization_members") return response(memberships.filter(row=>match(row,url.searchParams)));
  if (url.pathname === "/rest/v1/conversation_members") {
    if (url.searchParams.get("profile_id") === "eq."+ref(4)) return response({message:"Offline membership unavailable"},503);
    return response(communicationPage(conversationMembers,url.searchParams));
  }
  if (url.pathname === "/rest/v1/conversations") {
    if (url.searchParams.get("offset")==="50") return response({message:"Offline conversations unavailable"},503);
    const requested=url.searchParams.getAll("id").find(value=>value.startsWith("eq."));
    if(["eq."+ref(3695),"eq."+ref(3696)].includes(requested))return response([{...operationsThread,id:requested.slice(3),project_id:requested==="eq."+ref(3695)?ref(950):ref(959)}]);
    if(requested==="eq."+ref(3699))return response([operationsThreads[2]]);
    if(["eq."+ref(3698),"eq."+ref(3697)].includes(requested))return response([{...operationsThread,id:requested.slice(3)}]);
    if (requested==="eq."+ref(1799)) return response([{...clientConversations[2],id:ref(1799)}]);
    if (["eq."+ref(1797),"eq."+ref(1798)].includes(requested)) return response([{...conversation,id:requested.slice(3),project_id:null,conversation_type:"support",title:"Support conversation"}]);
    return response(communicationPage(clientConversations,url.searchParams));
  }
  if (url.pathname === "/rest/v1/messages") {
    if(url.searchParams.get("conversation_id")==="eq."+ref(3698))return response({message:"Offline internal history unavailable"},503);
    if(url.searchParams.get("conversation_id")==="eq."+ref(3697))return response([{...threadMessages[0],body:"FOREIGN-INTERNAL-MESSAGE-SECRET"}]);
    if (url.searchParams.get("conversation_id")==="eq."+ref(1798)) return response({message:"Offline message history unavailable"},503);
    if (url.searchParams.get("conversation_id")==="eq."+ref(1797)) return response([{...threadMessages[0],conversation_id:ref(1704),body:"FOREIGN-MESSAGE-SECRET"}]);
    return response(communicationPage(threadMessages,url.searchParams));
  }
  if (url.pathname === "/rest/v1/notifications") {
    if (request.method === "HEAD" && url.searchParams.get("recipient_id") === "eq." + delayedBadgeClient.id) await new Promise(resolve => setTimeout(resolve, 15000));
    if (request.method==="HEAD" && url.searchParams.get("recipient_id")==="eq."+ref(4)) return response({message:"Offline unread count unavailable"},503);
    if (url.searchParams.get("offset")==="50") return response({message:"Offline notifications unavailable"},503);
    if (url.searchParams.get("id")==="eq."+ref(1899)) return response([{...notification,id:ref(1899),recipient_id:ref(4),body:"FOREIGN-UPDATE-SECRET"}]);
    if (url.searchParams.get("id")==="eq."+ref(1898)) return response([{...notification,id:ref(1898),dismissed_at:timestamp,body:"DISMISSED-UPDATE-SECRET"}]);
    if (url.searchParams.get("id")==="eq."+adminNotification.id) return response([adminNotification]);
    if (request.method==="HEAD") return new Response(null,{headers:{"content-range":`0-0/${clientNotifications.filter(row=>match(row,url.searchParams)).length}`}});
    return response(communicationPage(clientNotifications,url.searchParams));
  }
  if (url.pathname === "/rest/v1/notification_deliveries") {
    const matching = notificationDeliveries.filter(row => match(row, url.searchParams));
    if (request.method === "PATCH") {
      const fields = await request.json();
      for (const row of matching) Object.assign(row, fields);
      return response(request.headers.get("accept")?.includes("object+json") ? matching[0] ?? null : matching);
    }
    return response(communicationPage(matching,url.searchParams));
  }
  if (url.pathname === "/rest/v1/notification_preferences") {
    if (url.searchParams.get("profile_id") === "eq." + clientWithoutPreferences.id) return response(null);
    if (url.searchParams.get("profile_id") === "eq." + founderId) return response({profile_id:founderId,in_app_enabled:true,email_enabled:true,urgent_email_enabled:true});
    if (url.searchParams.get("profile_id") !== "eq." + clientId) return response({message:"Offline preferences unavailable"},503);
    return response({profile_id:clientId,in_app_enabled:true,email_enabled:false,urgent_email_enabled:true,internal:"PREFERENCES-SECRET"});
  }
  if (url.pathname === "/rest/v1/bookings") {
    if (url.searchParams.get("offset") === "50") return response({message:"Offline bookings unavailable"},503);
    const id = url.searchParams.get("id");
    if (id === "eq." + ref(1599)) return response([{...clientBookings[3],id:ref(1599)}]);
    if (["eq."+ref(1598),"eq."+ref(1597)].includes(id)) return response([{...clientBookings[0],id:id.slice(3),availability_id:id.slice(3)}]);
    const offset=Number(url.searchParams.get("offset")??0),limit=Number(url.searchParams.get("limit")??100);
    return response(clientBookings.filter(row=>match(row,url.searchParams)).slice(offset,offset+limit));
  }
  if (url.pathname === "/rest/v1/availability") {
    if (url.searchParams.get("id")?.includes(ref(1598))) return response({message:"Offline time unavailable"},503);
    if (url.searchParams.get("id")?.includes(ref(1597))) return response([{id:ref(1597),start_time:"invalid",end_time:"invalid"}]);
    return response([{id:ref(1600),start_time:"2030-06-14T10:00:00Z",end_time:"2030-06-14T10:30:00Z"},{id:ref(1601),start_time:"2030-06-14T00:30:00+02:00",end_time:"2030-06-14T01:00:00+02:00"}].filter(row=>match(row,url.searchParams)));
  }
  if (url.pathname === "/rest/v1/documents" && url.searchParams.has("or")) {
    if (url.searchParams.get("offset") === "50") return response({message:"Offline documents unavailable"},503);
    const requested = url.searchParams.get("id");
    if (requested === "eq."+ref(1499)) return response([{...clientDocuments[3],id:ref(1499)}]);
    if (requested === "eq."+ref(1498)) return response([{...sharedDocument,id:ref(1498),visibility:null}]);
    const offset=Number(url.searchParams.get("offset")??0),limit=Number(url.searchParams.get("limit")??100);
    return response(clientDocuments.filter(row=>match(row,url.searchParams)).slice(offset,offset+limit));
  }
  if(url.pathname==="/rest/v1/agreements"){
    if(url.searchParams.get("id")==="eq."+ref(999))return response({message:"Offline agreement error"},503);
    const rows=agreements.filter(row=>match(row,url.searchParams)).slice(Number(url.searchParams.get("offset")??0),Number(url.searchParams.get("offset")??0)+Number(url.searchParams.get("limit")??100));
    return response(request.headers.get("accept")?.includes("object+json")?rows[0]??null:rows);
  }
  if(url.pathname==="/rest/v1/client_activation_records"){
    const rows=[activation].filter(row=>match(row,url.searchParams));
    return response(request.headers.get("accept")?.includes("object+json")?rows[0]??null:rows);
  }
  if(url.pathname==="/rest/v1/projects"){
    if (url.searchParams.has("or") && (url.searchParams.get("offset")==="50" || (url.searchParams.get("or").includes(ref(4)) && url.searchParams.get("select")?.includes("client_facing_status")))) return response({message:"Offline project preview unavailable"},503);
    const fixtures=[project,{...project,id:ref(959),title:"Incomplete delivery data"},{...project,id:ref(960),title:"Client delivery",status:"ready_for_client_review",client_facing_status:"Ready for Client Review",client_status_message:"Your delivery is ready to review."},{...project,id:ref(965),client_id:ref(4),title:"FOREIGN PROJECT",internal_status_explanation:"FOREIGN-PROJECT-SECRET"},{...project,id:ref(966),title:"Update history error fixture"},...Array.from({length:25},(_,index)=>({...project,id:ref(2900+index),title:`Client project ${index+1}`})),{...project,id:ref(2925),client_id:ref(4),organization_id:ref(1100),title:"Shared company project"}];
    const rows=communicationPage(fixtures,url.searchParams);
    return response(request.headers.get("accept")?.includes("object+json")?rows[0]??null:rows);
  }
  if (url.pathname==="/rest/v1/referral_commissions") {
    if (url.searchParams.get("offset")==="50") return response({message:"Offline referrals unavailable"},503);
    if (url.searchParams.get("id")==="eq."+ref(2899)) return response([{...referral,id:ref(2899),referrer_id:ref(4)}]);
    return response(communicationPage(clientReferrals,url.searchParams));
  }
  if (url.pathname==="/rest/v1/project_meetings") {
    if (url.searchParams.get("offset")==="50") return response({message:"Offline meetings unavailable"},503);
    const requested=url.searchParams.get("id");
    if (requested==="eq."+ref(2794)) return response({message:"Offline meeting detail unavailable"},503);
    if (requested==="eq."+ref(2799)) return response([{...clientMeetings[2],id:ref(2799)}]);
    if (requested==="eq."+ref(2798)) return response([{...meeting,id:ref(2798),timezone:"Not/AZone"}]);
    if (requested==="eq."+ref(2795)) return response([{...meeting,id:ref(2795),meeting_url:"javascript:alert(1)"}]);
    if (["eq."+ref(2797),"eq."+ref(2796)].includes(requested)) return response([{...meeting,id:requested.slice(3)}]);
    return response(communicationPage(clientMeetings,url.searchParams));
  }
  if (url.pathname==="/rest/v1/meeting_minutes") {
    const parent=url.searchParams.get("meeting_id");
    if (parent==="eq."+ref(2797)) return response({message:"Offline minutes unavailable"},503);
    if (parent==="eq."+ref(2796)) return response([{...sharedMinutes,meeting_id:ref(2796),client_visible:false,summary:"PRIVATE-MINUTES-SECRET"}]);
    const rows=communicationPage([sharedMinutes,{...sharedMinutes,id:ref(2751),meeting_id:ref(2701),client_visible:false,status:"draft",summary:"DRAFT-MINUTES-SECRET"}],url.searchParams);
    const columns=url.searchParams.get("select");
    return response(columns&&columns!=="*"?rows.map(row=>Object.fromEntries(columns.split(",").filter(column=>Object.hasOwn(row,column)).map(column=>[column,row[column]]))):rows);
  }
  if(["milestones","project_tasks","project_members","project_updates","documents","change_requests"].some(table=>url.pathname===`/rest/v1/${table}`)){
    if(url.searchParams.get("project_id")==="eq."+ref(959))return response({message:"Offline project child error"},503);
    if(url.pathname==="/rest/v1/project_updates"&&url.searchParams.get("project_id")==="eq."+ref(966))return response({message:"Offline update history unavailable"},503);
    const fixtures={milestones:[{id:ref(951),project_id:ref(950),title:"Design review",client_facing_title:"Public design review",status:"planning",due_date:null,client_visible:true,order_index:0},{id:ref(961),project_id:ref(960),title:"Delivery check",status:"planning",due_date:null,client_visible:true,order_index:0}],project_tasks:[{id:ref(952),project_id:ref(950),milestone_id:ref(951),title:"Prepare wireframes",status:"in_progress",visibility:"internal",assigned_to:founderId,due_date:null,order_index:0},{id:ref(962),project_id:ref(950),milestone_id:ref(951),title:"Internal task title",client_facing_title:"Client-facing task",status:"in_progress",visibility:"client",assigned_to:null,due_date:null,order_index:1},{id:ref(963),project_id:ref(950),milestone_id:ref(951),title:"UNCLASSIFIED-TASK-SECRET",status:"in_progress",visibility:null,assigned_to:null,due_date:null,order_index:2},{id:ref(964),project_id:ref(960),milestone_id:ref(961),title:"Unverified assignment fixture",status:"in_progress",visibility:"internal",assigned_to:ref(7777),due_date:null,order_index:0}],project_members:[{id:ref(955),project_id:ref(950),profile_id:founderId,membership_type:"primary_pm",is_primary:true,left_at:null,joined_at:timestamp},{id:ref(956),project_id:ref(950),profile_id:ref(3),membership_type:"member",is_primary:false,left_at:null,joined_at:timestamp}],project_updates:[{id:ref(953),project_id:ref(950),title:"Kickoff planning",body:"Internal planning update",visibility:"internal",created_at:timestamp},{id:ref(957),project_id:ref(950),title:"Design review update",body:"The discovery session is complete. We are preparing the first design review.",visibility:"client",created_at:timestamp}],documents:[{id:ref(954),project_id:ref(950),title:"Project scope",document_type:"scope",version_number:1,visibility:"client",status:"active",issued_at:timestamp}],change_requests:[{id:ref(970),project_id:ref(950),title:"Add reporting screen",description:"Please add a reporting screen with a downloadable summary.",reason:"Our operations team needs a new report.",status:"under_review",client_facing_message:null,created_at:timestamp,updated_at:timestamp,internal_notes:"CHANGE-PRIVATE-SECRET",cost_impact:"9007199254740999.99"},{id:ref(971),project_id:ref(950),title:"Previously approved item",description:"Add a signed-off reporting export.",reason:"Already approved.",status:"approved",client_facing_message:null,created_at:timestamp,updated_at:timestamp}]};
    if(url.pathname==="/rest/v1/change_requests")fixtures.change_requests[0].client_facing_message="Meridian is reviewing the scope, cost and timing for this request.";
    return response(fixtures[url.pathname.split("/").at(-1)].filter(row=>match(row,url.searchParams)));
  }
  if (url.pathname === "/rest/v1/rpc/meridian_client_invoices") {
    const args = await request.json();
    if (args.p_id === null) {
      if (args.p_page === 3) return response({code:"PGRST202",message:"Offline invoice service unavailable"},404);
      const header = args.p_page === 2 ? {...invoiceHeader,id:"00000000-0000-4000-8000-000000000853",invoice_number:"OFFLINE-INV-853"} : invoiceHeader;
      return response({invoices:[header],has_more:args.p_page===1,page:args.p_page});
    }
    if (["00000000-0000-4000-8000-000000000799","00000000-0000-4000-8000-000000000800"].includes(args.p_id)) return response({code:"42501",message:"Offline complete billing data unavailable"},403);
    if (args.p_id === invoiceId) { const value=invoiceDetail();value.items[0].quantity="9007199254740993.01";return response(value); }
    if (args.p_id === "00000000-0000-4000-8000-000000000852") { const value=invoiceDetail(); value.invoice.id=args.p_id; value.invoice.invoice_number="OFFLINE-INV-852"; value.invoice.payment_mode="milestone"; value.milestones=[{id:"00000000-0000-4000-8000-000000000853",title:"Discovery",payment_amount:"250.00",payment_status:"pending",payment_due_date:null}]; return response(value); }
    if (args.p_id === ref(855)) { const value=invoiceDetail(); value.invoice.id=ref(855); value.invoice.invoice_number="OFFLINE-INV-855"; value.invoice.amount=value.invoice.total_amount=value.invoice.subtotal=value.paid_total=value.payments[0].amount="9007199254740993.01"; value.balance_due="0.00"; value.receipts=[{id:ref(856),receipt_number:"OFFLINE-VOID-RECEIPT",amount:"9007199254740993.01",currency:"NGN",status:"voided",issued_at:timestamp,document_id:null}]; return response(value); }
    if (args.p_id === "00000000-0000-4000-8000-000000000851") {const value=invoiceDetail();value.invoice.id=args.p_id;value.invoice.status="draft";return response(value);}
    return response({invoice:null});
  }
  if (url.pathname === "/rest/v1/invoices") {
    if (!url.searchParams.has("id")) {
      const offset = url.searchParams.get("offset");
      if (offset === "0") return response(Array.from({ length: 51 }, (_, index) => ({ id: ref(1000 + index), invoice_number: `OFFLINE-ADMIN-INVOICE-${index + 1}`, client_id: clientId, client_organization_id: null, description: "Offline paged invoice", status: "issued", total_amount: "125.00", amount: "125.00", currency: "NGN", due_date: null, issued_at: timestamp, document_id: null, payment_mode: "full" })));
      if (offset === "50") return response(Array.from({ length: 3 }, (_, index) => ({ id: ref(1050 + index), invoice_number: `OFFLINE-ADMIN-INVOICE-${index + 51}`, client_id: clientId, client_organization_id: null, description: "Offline paged invoice", status: "issued", total_amount: "125.00", amount: "125.00", currency: "NGN", due_date: null, issued_at: timestamp, document_id: null, payment_mode: "full" })));
      if (offset === "100") return response({ message: "Offline invoice page unavailable" }, 503);
    }
    if (url.searchParams.get("id") === "eq.00000000-0000-4000-8000-000000000800") {
      return response({ id: "00000000-0000-4000-8000-000000000800", invoice_number: "OFFLINE-DEPENDENCY", billing_name: "Offline client", billing_email: null, description: "Offline invoice", status: "issued", amount: "9007199254740993.01", total_amount: "9007199254740993.01", currency: "NGN", project_id: null, payment_mode: "full", document_id: null });
    }
    if (url.searchParams.get("id") === "eq.00000000-0000-4000-8000-000000000801") {
      return response({ id: "00000000-0000-4000-8000-000000000801", invoice_number: "OFFLINE-CHILD-ERROR", billing_name: "Offline client", billing_email: null, description: "Invoice with unavailable child reads", status: "issued", amount: "15.00", total_amount: "15.00", currency: "NGN", project_id: null, payment_mode: "full", document_id: null });
    }
    if (url.searchParams.get("id") === "eq.00000000-0000-4000-8000-000000000802") {
      return response({ id: "00000000-0000-4000-8000-000000000802", invoice_number: "OFFLINE-DRAFT-INVOICE", billing_name: "Offline client", billing_email: null, description: "Draft invoice", status: "draft", amount: "15.00", total_amount: "15.00", currency: "NGN", project_id: null, payment_mode: "full", document_id: null });
    }
    return response({ code: "42501", message: "permission denied for table invoices" }, 403);
  }
  if (url.pathname === "/rest/v1/invoice_items") return url.searchParams.get("invoice_id") === "eq.00000000-0000-4000-8000-000000000802" ? response([{ id: "00000000-0000-4000-8000-000000000803", invoice_id: "00000000-0000-4000-8000-000000000802", description: "Offline design milestone", quantity: "1.500", unit_price: "2000.00", tax_amount: "0.00", line_total: "3000.00", internal_note: "INVOICE-ITEM-PRIVATE-SECRET" }]) : response([]);
  if (url.pathname === "/rest/v1/payment_receipts") return url.searchParams.get("invoice_id") === "eq.00000000-0000-4000-8000-000000000801" ? response({ message: "Offline receipts unavailable" }, 503) : response([]);
  if (url.pathname === "/rest/v1/payments") {
    const reference=url.searchParams.get("provider_reference")?.slice(3);
    if (reference && url.searchParams.has("client_id")) {
      if (reference==="offline-denied") return response({code:"42501",message:"Offline return lookup denied"},403);
      const payment={id:ref(870),client_id:clientId,invoice_id:invoiceId,provider_reference:reference,metadata:"PAYMENT-METADATA-SECRET"};
      const rows=reference==="offline-foreign"?[{...payment,client_id:ref(4)}]:reference==="offline-no-invoice"?[{...payment,invoice_id:ref(999)}]:reference==="offline-unmatched"?[{...payment,id:ref(871)}]:reference==="offline-ok"?[payment]:[];
      return response(request.headers.get("accept")?.includes("object+json")?rows[0]??null:rows);
    }
    if(!url.searchParams.has("invoice_id")&&url.searchParams.get("offset")==="25")return response({message:"Offline Admin payments unavailable"},503);
    if(!url.searchParams.has("invoice_id"))return response([financePayment]);
    if(url.searchParams.get("invoice_id")==="eq.00000000-0000-4000-8000-000000000801")return response({message:"Offline invoice payments unavailable"},503);
    if(url.searchParams.get("invoice_id")==="eq.00000000-0000-4000-8000-000000000800")return response([]);
    return response({code:"42501",message:"permission denied for table payments"},403);
  }
  if(url.pathname==="/rest/v1/refunds"){
    if(url.searchParams.get("offset")==="25")return response({message:"Offline Admin refunds unavailable"},503);
    if(url.searchParams.get("limit")==="50")return response({message:"Offline Finance refund overview unavailable"},503);
    return response([adminRefund]);
  }
  if(url.pathname==="/rest/v1/payment_reconciliation_events"){
    if(url.searchParams.get("offset")==="25")return response({message:"Offline reconciliation unavailable"},503);
    return response([{id:ref(885),payment_id:ref(880),reconciliation_status:"pending_review",created_at:timestamp,resolved_at:null,provider_event_id:"RECON-EVENT-PRIVATE-SECRET",notes:"RECON-INTERNAL-SECRET",expected_amount:"9007199254740993.01",provider_amount:"1.00",resolved_by:"RECON-ACTOR-SECRET"}]);
  }
  if(url.pathname==="/rest/v1/expenses"){
    if(url.searchParams.get("offset")==="25")return response({message:"Offline Admin expenses unavailable"},503);
    return response([{id:ref(881),amount:0.1,currency:"NGN",status:"pending",category:"hosting",description:"Monthly hosting renewal",incurred_at:"2026-01-01",created_at:timestamp,approved_at:null,department_id:ref(3100),project_id:null,document_id:null,submitted_by:"EXPENSE-SUBMITTER-SECRET",approved_by:"EXPENSE-APPROVER-SECRET"}]);
  }
  if(url.pathname==="/rest/v1/financial_adjustments"){
    if(url.searchParams.get("offset")==="25")return response({message:"Offline Admin adjustments unavailable"},503);
    return response([{id:ref(882),amount:"12.50",currency:"USD",status:"recorded",adjustment_type:"credit",reason:"Corrected invoice balance",created_at:timestamp,approved_at:null,invoice_id:ref(800),project_id:null,requested_by:"ADJUSTMENT-REQUESTER-SECRET",approved_by:"ADJUSTMENT-APPROVER-SECRET"}]);
  }
  if(url.pathname==="/rest/v1/tax_records"){
    if(url.searchParams.get("offset")==="25")return response({message:"Offline Admin tax records unavailable"},503);
    return response([{id:ref(884),tax_name:"VAT",tax_code:"VAT-STD",jurisdiction:"NG",rate:"0.0750",status:"recorded",created_at:timestamp,invoice_id:ref(800),payment_id:ref(880),tax_amount:"75.00",taxable_amount:"1000.00",private:"TAX-PRIVATE-SECRET"}]);
  }
  if (url.pathname === "/rest/v1/inquiries") {
    if ([...url.searchParams.values()].some(value => value.includes("provider-unavailable"))) return response({ message: "Offline enquiry error" }, 503);
    const offset = Number(url.searchParams.get("offset") ?? 0);
    const limit = Number(url.searchParams.get("limit") ?? 100);
    if(url.searchParams.has("or")&&url.searchParams.get("id")==="eq."+ref(1299))return response([{...clientEnquiries[2],id:ref(1299)}]);
    const rows = (url.searchParams.has("or")?clientEnquiries:inquiries).filter(row => match(row, url.searchParams)).slice(offset, offset + limit);
    return response(request.headers.get("accept")?.includes("object+json") ? rows[0] ?? null : rows);
  }
  if(url.pathname==="/rest/v1/support_cases"){
    const offset=Number(url.searchParams.get("offset")??0),limit=Number(url.searchParams.get("limit")??100);
    return response(clientSupport.filter(row=>match(row,url.searchParams)).slice(offset,offset+limit));
  }
  if (url.pathname === "/rest/v1/proposals") {
    if (request.method === "POST") {
      const payload = await request.json();
      const row = { ...payload, id: randomUUID(), created_at: timestamp, updated_at: timestamp, issued_at: null };
      records.set(row.id, row);
      return response(request.headers.get("accept")?.includes("object+json") ? row : [row], 201);
    }
    const rows = [...records.values()].filter(row => match(row, url.searchParams));
    if (request.method === "PATCH") {
      const fields = await request.json();
      for (const row of rows) Object.assign(row, fields);
    }
    return response(request.headers.get("accept")?.includes("object+json") ? rows[0] ?? null : rows);
  }
  throw new Error(`Unsupported offline provider operation: ${request.method} ${url.pathname}`);
};
