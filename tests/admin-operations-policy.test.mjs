import test from "node:test";
import assert from "node:assert/strict";
import {personRecord,employmentRecord,leaveRecord,recruitmentOpeningRecord,recruitmentApplicantRecord,supportResponsePreparationAllowed,hasCurrentEngagement,internalWorkingRelationship,communicationScopeAllows,ownMembershipIds,internalConversation,internalChannel,resourceAudienceFilter,resourceVisible,resourceRecord,ownAcknowledgement,prepareResource,operationsPage,supportCaseRecord,permissionRequestRecord,permissionGrantRecord,notificationDeliveryRecord,NOTIFICATION_STALE_OUTCOME_REVIEW_CODE} from "../lib/admin-operations-policy.ts";
const id=n=>`00000000-0000-4000-8000-${String(n).padStart(12,"0")}`;
const employee={id:id(3),departmentId:id(3100),relationship:"employee",superAdmin:false,manage:false,engagementCurrent:false};
const resource={id:id(3500),title:"Guide",audience:"staff",department_id:null,status:"published",created_by:id(1),version_number:2,requires_acknowledgement:true,content:"Approved content"};
test("support case projection bounds text and validates nullable relationship identifiers",()=>{
  const record=supportCaseRecord({id:id(1300),title:" Delivery question ",status:" open ",priority:"normal",description:"Client request",client_facing_message:"Next update",client_id:id(2),organization_id:null,project_id:id(1301),internal_notes:"PRIVATE"});
  assert.deepEqual(record,{id:id(1300),title:"Delivery question",status:"open",priority:"normal",createdAt:null,updatedAt:null,description:"Client request",clientMessage:"Next update",projectId:id(1301),organizationId:null,clientId:id(2)});
  assert.equal(JSON.stringify(record).includes("PRIVATE"),false);
  for(const fields of [{title:"x".repeat(161)},{status:"x".repeat(81)},{priority:"x".repeat(41)},{description:"x".repeat(5001)},{client_facing_message:"x".repeat(2001)},{client_id:"not-a-uuid"},{project_id:"not-a-uuid"}])assert.throws(()=>supportCaseRecord({id:id(1300),title:"Support",status:"open",priority:"normal",...fields}));
  assert.throws(()=>supportCaseRecord({id:id(1300),title:"   ",status:"open",priority:"normal"}));
});
test("support response preparation is limited to active workflow states",()=>{
  for(const status of ["open","in_progress","waiting_for_client","escalated"])assert.equal(supportResponsePreparationAllowed(status),true);
  for(const status of ["resolved","closed","cancelled","unknown",""])assert.equal(supportResponsePreparationAllowed(status),false);
});
test("notification delivery projection omits provider payload, recipient and error data",()=>{
  const record=notificationDeliveryRecord({id:id(1808),notification_id:id(1807),channel:"email",status:"failed",attempt_count:5,created_at:"2026-01-01T00:00:00Z",updated_at:"2026-01-01T00:02:00Z",last_attempt_at:"2026-01-01T00:01:00Z",sent_at:null,provider:"resend",provider_message_id:"PROVIDER-MESSAGE-SECRET",error_message:"RECIPIENT-ERROR-SECRET",metadata:{email:"PRIVATE"},recipient_email:"PRIVATE-EMAIL"});
  assert.deepEqual(record,{id:id(1808),notificationId:id(1807),channel:"email",status:"failed",attemptCount:5,createdAt:"2026-01-01T00:00:00Z",updatedAt:"2026-01-01T00:02:00Z",lastAttemptAt:"2026-01-01T00:01:00Z",sentAt:null,provider:"resend",reviewRequired:false,reviewMessage:null});
  const review=notificationDeliveryRecord({id:id(1808),notification_id:id(1807),channel:"email",status:"failed",attempt_count:2,created_at:"2026-01-01T00:00:00Z",error_message:NOTIFICATION_STALE_OUTCOME_REVIEW_CODE,provider_message_id:"PRIVATE-PROVIDER-ID"});
  assert.deepEqual([review.reviewRequired,review.reviewMessage],[true,"Provider outcome may be unknown. Check Resend before any retry."]);
  assert.equal(JSON.stringify(review).includes("PRIVATE-PROVIDER-ID"),false);
  for(const fields of [{attempt_count:6},{attempt_count:-1},{notification_id:"invalid"},{channel:""},{status:""},{created_at:"invalid"}])assert.throws(()=>notificationDeliveryRecord({id:id(1808),notification_id:id(1807),channel:"email",status:"failed",attempt_count:1,created_at:"2026-01-01T00:00:00Z",...fields}));
});
test("permission request projection validates scoped IDs, approver and requested review dates",()=>{
  const base={id:id(4200),requester_id:id(3),permission_key:"projects.edit",request_type:"request",scope_type:"project",scope_id:id(950),reason:"Edit project milestones for the assigned delivery team.",status:"pending",requested_starts_at:"2026-03-10T10:00:00Z",requested_expires_at:"2026-03-20T10:00:00Z",current_approver_id:id(1),resolved_at:null,resolution_note:null};
  const record=permissionRequestRecord(base);
  assert.equal(record.scopeId,id(950));assert.equal(record.currentApproverId,id(1));assert.equal(record.status,"pending");
  for(const fields of [{requester_id:"bad"},{scope_id:"bad"},{current_approver_id:"bad"},{permission_key:"Finance.manage"},{permission_key:"x".repeat(101)},{scope_type:"all"},{reason:" "},{reason:"x".repeat(1001)},{requested_starts_at:"not-a-date"},{requested_expires_at:"2026-03-01T00:00:00Z"},{resolved_at:"not-a-date"},{resolution_note:"x".repeat(2001)}])assert.throws(()=>permissionRequestRecord({...base,...fields}));
  assert.equal(permissionRequestRecord({...base,scope_type:"global",scope_id:null,requested_starts_at:null,requested_expires_at:null}).scopeId,null);
});
test("permission grant projection rejects malformed start, expiry and revocation timestamps",()=>{
  const base={id:id(4300),user_id:id(3),permission_key:"projects.edit",grant_type:"temporary",scope_type:"project",scope_id:id(950),starts_at:"2026-03-10T10:00:00Z",expires_at:"2026-03-20T10:00:00Z",revoked_at:null,reason:"Temporary scoped project access"};
  const grant=permissionGrantRecord(base);
  assert.equal(grant.startsAt,base.starts_at);assert.equal(grant.expiresAt,base.expires_at);assert.equal(grant.revokedAt,null);
  assert.equal(permissionGrantRecord({...base,starts_at:null,expires_at:null,revoked_at:null}).expiresAt,null);
  for(const fields of [{starts_at:"not-a-date"},{expires_at:"not-a-date"},{revoked_at:"not-a-date"}])assert.throws(()=>permissionGrantRecord({...base,...fields}));
});
test("directory and HR projections preserve distinct role/relationship data without compensation or private fields",()=>{
  const person=personRecord({id:id(5),role:"staff",relationship_type:"contractor",employment_status:"active",private:"SECRET"});
  assert.equal(person.role,"staff");assert.equal(person.relationship,"contractor");assert.equal(JSON.stringify(person).includes("SECRET"),false);
  assert.equal(internalWorkingRelationship(person.relationship),false);assert.equal(internalWorkingRelationship("employee"),true);
  const employment=employmentRecord({id:id(3400),contractor_id:id(5),scope_summary:"Delivery",status:"active",agreed_amount:"FINANCE-SECRET",agreement_document_id:"FILE-SECRET"},"contractors");
  assert.equal(employment.profileId,id(5));assert.equal(JSON.stringify(employment).includes("SECRET"),false);
});
test("leave projections validate dates and omit private reasons and approver identity",()=>{
  const record=leaveRecord({id:id(4600),profile_id:id(3),leave_type:"annual",start_date:"2026-06-10",end_date:"2026-06-12",status:"pending",created_at:"2026-01-01T00:00:00Z",reason:"PRIVATE",approved_by:id(1)});
  assert.deepEqual(record,{id:id(4600),profileId:id(3),leaveType:"annual",startDate:"2026-06-10",endDate:"2026-06-12",status:"pending",createdAt:"2026-01-01T00:00:00Z"});
  assert.equal(JSON.stringify(record).includes("PRIVATE"),false);
  for(const change of [{profile_id:"bad"},{leave_type:"x".repeat(81)},{start_date:"2026-02-30"},{end_date:"2026-06-01"},{status:""},{created_at:"not-a-date"}])assert.throws(()=>leaveRecord({id:id(4600),profile_id:id(3),leave_type:"annual",start_date:"2026-06-10",end_date:"2026-06-12",status:"pending",created_at:"2026-01-01T00:00:00Z",...change}));
});
test("recruitment projections validate opening and applicant scope while omitting extra candidate fields",()=>{
  const opening=recruitmentOpeningRecord({id:id(4700),title:"Delivery coordinator",status:"open",employment_type:"Full-time",department_id:id(3100),description:"Coordinate delivery reviews.",created_at:"2026-01-01T00:00:00Z",created_by:id(1)});
  assert.equal(opening.title,"Delivery coordinator");assert.equal(opening.departmentId,id(3100));assert.equal(JSON.stringify(opening).includes(id(1)),false);
  const applicant=recruitmentApplicantRecord({id:id(4710),opening_id:id(4700),name:"Ruth Candidate",email:"ruth@example.invalid",stage:"screening",created_at:"2026-01-01T00:00:00Z",phone:"PRIVATE",notes:"PRIVATE",resume_media_file_id:id(4711)},id(4700));
  assert.deepEqual(applicant,{id:id(4710),openingId:id(4700),name:"Ruth Candidate",email:"ruth@example.invalid",stage:"screening",createdAt:"2026-01-01T00:00:00Z"});
  for(const fields of [{opening_id:id(4701)},{name:""},{email:"invalid"},{stage:""},{name:"x".repeat(201)}])assert.throws(()=>recruitmentApplicantRecord({id:id(4710),opening_id:id(4700),name:"Ruth Candidate",email:"ruth@example.invalid",stage:"screening",...fields},id(4700)));
  for(const fields of [{title:""},{status:""},{department_id:"bad"},{description:"x".repeat(5001)}])assert.throws(()=>recruitmentOpeningRecord({id:id(4700),title:"Delivery coordinator",status:"open",...fields}));
});
test("internal membership is current and actor-bound even when a global communication permission exists",()=>{
  const member={conversation_id:id(3600),profile_id:id(3),left_at:null};
  assert.deepEqual(ownMembershipIds([member],id(3),"conversation_id"),[id(3600)]);
  assert.throws(()=>ownMembershipIds([{...member,left_at:"2026-01-01"}],id(3),"conversation_id"));
  assert.throws(()=>ownMembershipIds([{...member,profile_id:id(4)}],id(3),"conversation_id"));
  assert.throws(()=>internalConversation({id:id(3601)},[id(3600)]));
  assert.throws(()=>internalChannel({id:id(3800),is_private:true},[id(3800)]));
  assert.equal(communicationScopeAllows({project_id:id(950)},"conversations",id(3100),[],false,false),false);
  assert.equal(communicationScopeAllows({project_id:id(950)},"conversations",id(3100),[id(950)],false,false),true);
  assert.equal(communicationScopeAllows({project_id:id(950)},"conversations",id(3100),[],true,false),true);
  assert.equal(communicationScopeAllows({project_id:null,department_id:id(3101)},"channels",id(3100),[],false,false),false);
});
test("resource audiences distinguish staff, contractors and department assignment",()=>{
  assert.equal(resourceVisible(resource,employee),true);
  const contractor={...employee,relationship:"contractor",engagementCurrent:true};
  assert.equal(resourceVisible(resource,contractor),false);
  assert.equal(resourceVisible({...resource,audience:"staff_and_contractors"},contractor),true);
  assert.equal(resourceVisible({...resource,audience:"staff_and_contractors"},{...contractor,engagementCurrent:false}),false);
  const engagement={id:id(3400),contractor_id:id(3),status:"active",start_date:"2026-01-01",end_date:"2026-12-31"};
  assert.equal(hasCurrentEngagement([engagement],id(3),new Date("2026-12-31T12:00:00Z")),true);
  assert.equal(hasCurrentEngagement([engagement],id(3),new Date("2027-01-01T00:00:00Z")),false);
  assert.equal(hasCurrentEngagement([{...engagement,status:"ended"}],id(3),new Date("2026-06-01T00:00:00Z")),false);
  assert.throws(()=>hasCurrentEngagement([{...engagement,contractor_id:id(4)}],id(3)));
  assert.equal(resourceVisible({...resource,audience:"department",department_id:id(3100)},employee),true);
  assert.equal(resourceVisible({...resource,audience:"department",department_id:id(3101)},employee),false);
  assert.equal(resourceVisible({...resource,audience:"founder"},employee),false);
  assert.equal(resourceVisible({...resource,department_id:id(3101)},employee),false);
  assert.throws(()=>resourceAudienceFilter({...employee,relationship:"unmapped"}));
});
test("draft reading requires management and the same creator without bypassing the audience boundary",()=>{
  const own={...resource,status:"draft",created_by:id(3)};
  assert.equal(resourceVisible(own,employee),false);
  assert.equal(resourceVisible(own,{...employee,manage:true}),true);
  assert.equal(resourceVisible({...own,created_by:id(4)},{...employee,manage:true}),false);
  assert.equal(resourceVisible({...own,audience:"founder"},{...employee,manage:true}),false);
  assert.equal(resourceVisible({...own,audience:"founder"},{...employee,superAdmin:true}),true);
});
test("current resource projections omit actors/files and reject unsafe external URLs",()=>{
  const result=resourceRecord({...resource,media_file_id:"SECRET",created_by:id(1),external_url:"javascript:alert(1)"},employee);
  assert.equal(result.external,null);assert.equal(JSON.stringify(result).includes("SECRET"),false);assert.equal(Object.hasOwn(result,"created_by"),false);
  assert.equal(resourceRecord({...resource,external_url:"https://example.invalid/guide"},employee).external,"https://example.invalid/guide");
  assert.throws(()=>resourceRecord({...resource,version_number:null},employee));
});
test("acknowledgement evidence must match the actor, resource and exact current version",()=>{
  const record={profile_id:id(3),resource_id:id(3500),version_number:2,acknowledged_at:"2026-01-01T00:00:00Z"};
  assert.deepEqual(ownAcknowledgement(record,id(3),id(3500),2),{at:record.acknowledged_at});
  for(const fields of [{version_number:1},{profile_id:id(4)},{resource_id:id(3501)},{acknowledged_at:"bad"}])assert.throws(()=>ownAcknowledgement({...record,...fields},id(3),id(3500),2));
});
test("resource preparation validates planned content without supplying publishing or acknowledgement evidence",()=>{
  const input={title:"Operating guide",summary:"Summary",content:"A complete resource preparation for the team.",type:"guide",audience:"staff",change:"Initial version",acknowledgement:true};
  assert.equal(prepareResource(input).ok,true);
  for(const fields of [{title:"x"},{content:"short"},{change:"x"},{audience:"all_users"},{type:"grant_admin"}])assert.equal(prepareResource({...input,...fields}).ok,false);
  const result=prepareResource(input);assert.equal(Object.hasOwn(result.draft,"published_at"),false);assert.equal(Object.hasOwn(result.draft,"created_by"),false);
  assert.equal(operationsPage(["2"]),1);assert.equal(operationsPage("99999"),10000);
});
