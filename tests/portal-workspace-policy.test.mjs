import test from "node:test";
import assert from "node:assert/strict";
import {portalOwnerFilter,portalOwnsRecord,projectEnquiry,projectSupportCase,clientProjectUpdate,clientProjectChangeRequest,supportFollowUpAllowed,prepareSupportFollowUp,projectReviewContext,publicOrganization,prepareClientRequest,prepareDeliveryResponse,portalPage} from "../lib/portal-workspace-policy.ts";
const user="00000000-0000-4000-8000-000000000002",org="00000000-0000-4000-8000-000000001100";
const scope={userId:user,organizations:[org]};
test("client ownership requires the authenticated subject or current organization membership, never an email match",()=>{
  assert.equal(portalOwnsRecord({submitted_by_profile_id:user,organization_id:null},scope,"submitted_by_profile_id"),true);
  assert.equal(portalOwnsRecord({submitted_by_profile_id:null,email:"same@example.invalid"},scope,"submitted_by_profile_id"),false);
  assert.equal(portalOwnsRecord({client_id:"other",organization_id:org},scope,"client_id"),true);
  assert.equal(portalOwnsRecord({client_id:user,organization_id:org},{...scope,organizations:[]},"client_id"),false);
  assert.throws(()=>portalOwnerFilter({...scope,userId:"bad)"},"client_id"));
  assert.throws(()=>portalOwnerFilter(scope,"client_id.eq.bad"));
});
test("client projections remove internal workflow, routing, actor and triage fields",()=>{
  const privateFields={internal_explanation:"SECRET",internal_notes:"SECRET",reviewed_by:"SECRET",priority:"SECRET",conversation_id:"SECRET",reason_code:"SECRET",submitter_ip:"SECRET"};
  const enquiry=projectEnquiry({id:user,status:"route_finance_manager",service_interest:"Website",...privateFields});
  const support=projectSupportCase({id:user,title:"Support",status:"open",...privateFields});
  assert.equal(enquiry.status,"Update pending");assert.equal(JSON.stringify({enquiry,support}).includes("SECRET"),false);
  assert.equal(projectEnquiry({id:user,status:"new"}).status,"Received");
  assert.equal(support.followUpAllowed,true);
  assert.equal(projectSupportCase({id:user,title:"Support",status:"closed"}).followUpAllowed,false);
});
test("project update projection is project-scoped, client-visible and bounded",()=>{
  const update={id:user,project_id:org,title:"  Design update ",body:"  Client-ready progress details.  ",visibility:"CLIENT",created_at:"2030-06-14T10:00:00.000Z",internal_notes:"PRIVATE-SECRET"};
  assert.deepEqual(clientProjectUpdate(update,org),{id:user,title:"Design update",body:"Client-ready progress details.",createdAt:update.created_at});
  assert.throws(()=>clientProjectUpdate({...update,project_id:user},org));
  assert.throws(()=>clientProjectUpdate({...update,visibility:"internal"},org));
  assert.throws(()=>clientProjectUpdate({...update,body:""},org));
  assert.equal(JSON.stringify(clientProjectUpdate(update,org)).includes("PRIVATE-SECRET"),false);
});
test("project change request projection keeps only client-safe details for its project",()=>{
  const request={id:user,project_id:org,title:"  Add report  ",description:"  Add a reporting screen and downloadable summary.  ",client_facing_message:"The request is under review.",status:"under_review",created_at:"2030-06-14T10:00:00.000Z",internal_notes:"PRIVATE-CHANGE-SECRET",cost_impact:"9007199254740999.99"};
  const result=clientProjectChangeRequest(request,org);
  assert.deepEqual(result,{id:user,title:"Add report",description:"Add a reporting screen and downloadable summary.",clientMessage:"The request is under review.",status:"Under review",createdAt:request.created_at});
  assert.equal(JSON.stringify(result).includes("PRIVATE-CHANGE-SECRET"),false);
  assert.throws(()=>clientProjectChangeRequest({...request,project_id:user},org));
  assert.throws(()=>clientProjectChangeRequest({...request,description:""},org));
});
test("support follow-up preparation is bounded and only open states allow a reply draft",()=>{
  for(const status of ["open","in progress","waiting_for_client","waiting on client","escalated"])assert.equal(supportFollowUpAllowed(status),true);
  for(const status of ["resolved","closed","cancelled","unknown",null])assert.equal(supportFollowUpAllowed(status),false);
  assert.equal(prepareSupportFollowUp({message:" short "}).ok,false);
  assert.deepEqual(prepareSupportFollowUp({message:"  Please share another update.  "}),{ok:true,draft:{message:"Please share another update."}});
  assert.equal(prepareSupportFollowUp({message:"x".repeat(2001)}).ok,false);
});
test("organization links exclude executable schemes and credential-bearing URLs",()=>{
  for(const website_url of ["javascript:alert(1)","data:text/html,hi","https://user:password@example.invalid"]){assert.equal(publicOrganization({id:org,name:"Company",website_url}).website,null);}
  assert.equal(publicOrganization({id:org,website_url:"https://example.invalid"}).website,"https://example.invalid/");
});
test("enquiry preparation validates consent and support preparation does not invent routing fields",()=>{
  const fields={subject:"Website project",message:"We need a new booking website.",business:"Company",budget:"Discuss",timeline:"Next quarter",consent:false};
  assert.equal(prepareClientRequest("enquiry",fields).ok,false);
  const ready=prepareClientRequest("enquiry",{...fields,consent:true});assert.equal(ready.ok,true);assert.equal(Object.hasOwn(ready.draft,"submitted_by_profile_id"),false);
  assert.equal(prepareClientRequest("support",fields).ok,true);
  assert.equal(prepareClientRequest("support",{...fields,message:"Short"}).ok,false);
});
test("delivery review opens only at the review stage and approval preparation requires confirmation",()=>{
  assert.equal(projectReviewContext({id:user,status:"Ready for Client Review",internal_status_explanation:"SECRET"}).canReview,true);
  for(const status of ["planning","completed","payment_issue",null])assert.equal(projectReviewContext({id:user,status}).canReview,false);
  assert.equal(prepareDeliveryResponse({decision:"approve_delivery",note:"",confirmed:false}).ok,false);
  assert.equal(prepareDeliveryResponse({decision:"approve_delivery",note:"",confirmed:true}).ok,false);
  assert.equal(prepareDeliveryResponse({decision:"approve_delivery",note:"",confirmed:true,reviewChecks:{scope:true,deliverables:true,handoff:true,openItems:true}}).ok,true);
  assert.equal(prepareDeliveryResponse({decision:"approve_delivery",note:"",confirmed:true,reviewChecks:{scope:true,deliverables:true,handoff:false,openItems:true}}).ok,false);
  assert.equal(prepareDeliveryResponse({decision:"request_changes",note:"short",confirmed:false}).ok,false);
  assert.equal(prepareDeliveryResponse({decision:"complete_project",note:"",confirmed:true}).ok,false);
});
test("portal pages are bounded and malformed pagination cannot change resource scope",()=>{
  for(const page of ["0","-2","Infinity","2.5",["1","2"]])assert.equal(portalPage(page),1);
  assert.equal(portalPage("99999"),10000);
});
