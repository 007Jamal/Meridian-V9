export const commercialStages = [
  {key:"enquiries",label:"Enquiries",href:"/admin/inquiries",description:"Understand each request and record its next step."},
  {key:"proposals",label:"Proposals",href:"/admin/proposals",description:"Prepare scope, deliverables and commercial terms."},
  {key:"agreements",label:"Agreements",href:"/admin/agreements",description:"Review document versions and client acceptance."},
  {key:"billing",label:"Billing",href:"/admin/invoices",description:"Follow issued invoices and payment evidence."},
  {key:"activation",label:"Activation",href:"/admin/activations",description:"Review the conditions for starting delivery."},
  {key:"projects",label:"Projects",href:"/admin/projects",description:"Organize delivery, teams, milestones and updates."},
] as const;
export type CommercialStage=(typeof commercialStages)[number]["key"];
export function structurePage(value:string|string[]|undefined){
  const n=typeof value==="string"?Number(value):1;
  return Number.isSafeInteger(n)&&n>0?Math.min(n,10000):1;
}
export type ReadinessFacts={proposal:boolean|null;agreement:boolean|null;finance:boolean|null;approval:boolean|null};
export function activationReadiness(facts:ReadinessFacts){
  const labels={proposal:"Proposal acceptance",agreement:"Agreement acceptance",finance:"Financial clearance",approval:"Activation approval"};
  const checks=(Object.keys(labels) as (keyof ReadinessFacts)[]).map(key=>({key,label:labels[key],state:facts[key]===null?"unverified" as const:facts[key]?"recorded" as const:"pending" as const}));
  return {checks,allRecorded:checks.every(check=>check.state==="recorded")};
}
export function agreementSetup(input:{title:string;version:string;documentName:string}){
  const title=input.title.trim(),version=input.version.trim(),documentName=input.documentName.trim();
  if(title.length<3||title.length>180)return {ok:false as const,error:"Use 3–180 characters for the agreement title."};
  if(!version||version.length>40)return {ok:false as const,error:"Enter a version label of up to 40 characters."};
  if(documentName.length>200||/[\/\\\x00-\x1f]/.test(documentName))return {ok:false as const,error:"Enter a document name without folders or special control characters."};
  return {ok:true as const,draft:{title,version,documentName}};
}
