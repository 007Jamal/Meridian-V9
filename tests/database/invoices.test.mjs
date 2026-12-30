import { before, beforeEach, after, test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { spawnSync } from "node:child_process";
const image="postgres:17-alpine@sha256:84962f84a57fd2e6333de040999ad81cb6497e10bbf428579955fec06c5db325";
const env={...process.env};
for(const name of ["DOCKER_HOST","DOCKER_CONTEXT","DOCKER_TLS","DOCKER_TLS_VERIFY","DOCKER_CERT_PATH"]) delete env[name];
const id=n=>`00000000-0000-4000-8000-${String(n).padStart(12,"0")}`;
const literal=value=>value===null?"null":`'${String(value).replaceAll("'","''")}'`;
const repair=readFileSync(new URL("../../supabase/repairs/003_client_invoice_read_api.sql",import.meta.url),"utf8");
let container,beforeInstall,afterInstall;
function docker(args,input){return spawnSync("docker",["--host=unix:///var/run/docker.sock",...args],{env,input,encoding:"utf8",maxBuffer:4*1024*1024});}
function raw(statement,actor,role="authenticated"){
 assert.match(container,/^[a-f0-9]{64}$/);
 return docker(["exec","-i",container,"psql","-U","postgres","-d","invoice_test","-X","-q","-t","-A","--set=ON_ERROR_STOP=1","--set=VERBOSITY=verbose"],`set client_min_messages=warning; ${actor?`set role ${role}; set request.jwt.claim.sub=${literal(id(actor))};`:""}\n${statement}`);
}
function sql(statement,actor,role){const r=raw(statement,actor,role);assert.equal(r.status,0,r.stderr);return r.stdout.trim();}
function json(statement,actor,role){return JSON.parse(sql(statement,actor,role));}
function call(record=null,page=1){return `select public.meridian_client_invoices(${record===null?"null":literal(id(record))},${page===null?"null":page});`;}
function read(record=null,actor=1,page=1){return json(call(record,page),actor);}
function reject(statement,actor=1,code="42501",role){const r=raw(statement,actor,role);assert.notEqual(r.status,0);assert.match(r.stderr,new RegExp(code));}
function snapshot(){return json(`select jsonb_build_object('policies',(select jsonb_agg(to_jsonb(p) order by tablename,policyname) from pg_policies p where schemaname='public'),
 'acl',(select jsonb_agg(jsonb_build_object('table',relname,'acl',relacl::text) order by relname) from pg_class where relnamespace='public'::regnamespace and relkind='r'),
 'invoices',(select jsonb_agg(to_jsonb(i) order by id) from invoices i),'helper',pg_get_functiondef('public.has_permission(text)'::regprocedure));`);}
function seed(){sql(`truncate public.profiles,public.client_organizations,public.client_organization_members,public.projects,public.invoices,public.invoice_items,public.payments,public.payment_receipts,public.milestones;
 insert into profiles values ${[1,2,3,4,5].map(n=>`(${literal(id(n))},'${n===5?"staff":"client"}','active',null)`).join(",")};
 insert into client_organizations values (${literal(id(100))},'active'),(${literal(id(101))},'inactive');
 insert into client_organization_members values (${literal(id(100))},${literal(id(3))}),(${literal(id(101))},${literal(id(3))});
 insert into projects values (${literal(id(300))},${literal(id(1))},null,'Public project','INTERNAL-SECRET'),(${literal(id(301))},${literal(id(2))},null,'FOREIGN-PROJECT',null);
 insert into invoices(id,client_id,client_organization_id,invoice_number,amount,total_amount) values
 ${[[200,1,null],[201,4,100],[202,1,null],[203,1,null],[204,4,101],[205,2,null],[206,1,null],[207,1,null]].map(([n,client,org])=>`(${literal(id(n))},${literal(id(client))},${org?literal(id(org)):"null"},'FIXTURE-${n}',1000.10,1000.10)`).join(",")};
 update invoices set issued_at=null,status='draft' where id=${literal(id(202))};
 update invoices set status='draft' where id=${literal(id(203))};
 update invoices set project_id=${literal(id(300))},payment_mode='milestone' where id=${literal(id(206))};
 update invoices set project_id=${literal(id(301))} where id=${literal(id(207))};
 insert into invoice_items values (${literal(id(500))},${literal(id(200))},'Website design',1,1000.10,0,1000.10,'2026-01-01Z'),(${literal(id(501))},${literal(id(205))},'FOREIGN-ITEM',1,1,0,1,'2026-01-01Z');
 insert into payments(id,invoice_id,amount,status,provider_reference,metadata) values
 (${literal(id(600))},${literal(id(200))},0.10,'successful','PROVIDER-SECRET','{"secret":true}'),
 (${literal(id(601))},${literal(id(200))},0.20,'successful',null,null),
 (${literal(id(602))},${literal(id(200))},0.50,'pending',null,null),
 (${literal(id(603))},${literal(id(205))},900,'successful',null,null);
 insert into payment_receipts(id,invoice_id,receipt_number,amount,issued_at,metadata) values
 (${literal(id(700))},${literal(id(200))},'VISIBLE-RECEIPT',0.10,'2026-01-01Z','{"secret":true}'),
 (${literal(id(701))},${literal(id(200))},'DRAFT-RECEIPT',0.10,null,null);
 insert into milestones(id,project_id,title,client_facing_title,payment_amount,client_visible) values
 (${literal(id(400))},${literal(id(300))},'Internal milestone name','Public milestone',100,true),
 (${literal(id(401))},${literal(id(300))},'HIDDEN-MILESTONE',null,100,false);`);}
before(async()=>{
 const r=docker(["run","--detach","--rm","--network=none","--env=POSTGRES_DB=invoice_test","--env=POSTGRES_PASSWORD=local-fixture-only","--label=meridian.test=invoices",image]);
 assert.equal(r.status,0,r.stderr);container=r.stdout.trim();assert.match(container,/^[a-f0-9]{64}$/);
 let ready=false;for(let i=0;i<60;i++){if(docker(["exec",container,"pg_isready","-h","127.0.0.1","-U","postgres","-d","invoice_test"]).status===0){ready=true;break;}await new Promise(r=>setTimeout(r,500));}assert.ok(ready);
 sql(readFileSync(new URL("./invoice-schema.sql",import.meta.url),"utf8"));
 const inventory=JSON.parse(readFileSync(new URL("../../supabase/baseline/project-invoice-policy-inventory.json",import.meta.url),"utf8"));
 for(const p of inventory.policies)sql(`create policy ${p.policyname} on public.${p.tablename} for ${p.cmd} to authenticated ${p.qual?`using (${p.qual})`:""} ${p.with_check?`with check (${p.with_check})`:""};`);
 seed();beforeInstall=snapshot();sql(repair);afterInstall=snapshot();
});
beforeEach(seed);
after(()=>{if(container&&/^[a-f0-9]{64}$/.test(container))assert.equal(docker(["rm","--force","--volumes",container]).status,0);});
test("installation preserves supplied policies, existing grants, helper definitions and invoice records",()=>assert.deepEqual(afterInstall,beforeInstall));
test("the gateway reads issued own invoices while direct table access stays denied",()=>{
 reject("select id from invoices;");
 const result=read();assert.deepEqual(result.invoices.map(x=>x.id).sort(),[200,206,207].map(id));
 assert.equal(read(200).invoice.id,id(200));assert.equal(result.has_more,false);
});
test("foreign, draft, issued-but-draft and nonexistent invoices disclose the same empty result",()=>{
 for(const record of [201,202,203,204,205,999])assert.deepEqual(read(record),{invoice:null});
  sql(`update invoices set status=' DRAFT ' where id=${literal(id(203))};`);
  assert.deepEqual(read(203),{invoice:null});
});
test("organization ownership requires current active membership even for the named billing contact",()=>{
 assert.equal(read(201,3).invoice.id,id(201));assert.deepEqual(read(201,4),{invoice:null});
 sql(`delete from client_organization_members where profile_id=${literal(id(3))};`);
 assert.deepEqual(read(201,3),{invoice:null});
});
test("inactive organizations do not permit a member to view invoices",()=>assert.deepEqual(read(204,3),{invoice:null}));
test("inactive, suspended, missing and unknown-role accounts are denied",()=>{
 for(const fields of ["employment_status='inactive'","employment_status='active',suspended_at=now()","suspended_at=null,role='unknown'"]){sql(`update profiles set ${fields} where id=${literal(id(1))};`);reject(call(200));}
 reject(call(200),99);
});
test("canonical and legacy active account labels retain own billing access",()=>{
 for(const role of ["super_admin","admin","staff","client","founder","ceo","lead","contractor"]){sql(`update profiles set role=${literal(role)} where id=${literal(id(1))};`);assert.equal(read(200).invoice.id,id(200));}
});
test("finance authority alone does not turn the client portal into an all-client billing view",()=>assert.deepEqual(read(null,5).invoices,[]));
test("balances use exact decimal arithmetic and exclude pending/foreign payments",()=>{
  sql(`update payment_receipts set issued_at='2026-01-01Z',status='draft' where id=${literal(id(701))};`);
 const r=read(200);assert.equal(r.paid_total,"0.30");assert.equal(r.balance_due,"999.80");assert.equal(r.invoice.total_amount,"1000.10");
 assert.equal(r.items.length,1);assert.equal(r.receipts.length,1);
});
test("provider secrets, metadata, ownership IDs and internal project fields are excluded",()=>{
 const r=read(200);assert.equal(Object.hasOwn(r.invoice,"client_id"),false);
 const serialized=JSON.stringify(r);for(const secret of ["PROVIDER-SECRET","FOREIGN-ITEM","DRAFT-RECEIPT","metadata"])assert.equal(serialized.includes(secret),false);
});
test("only visible milestones and authorized linked project context are returned",()=>{
 const r=read(206);assert.equal(r.project.title,"Public project");assert.equal(r.milestones.length,1);assert.equal(r.milestones[0].title,"Public milestone");
 assert.equal(JSON.stringify(r).includes("INTERNAL-SECRET"),false);assert.equal(read(207).project,null);
});
test("large histories fail closed instead of silently truncating financial details",()=>{
 sql(`insert into invoice_items(id,invoice_id,description,quantity,unit_price,tax_amount,line_total) select gen_random_uuid(),${literal(id(200))},'Bounded item',1,1,0,1 from generate_series(1,201);`);
 reject(call(200),1,"54000");
});
test("mismatched successful payment currency is rejected",()=>{
 sql(`update payments set currency='USD' where id=${literal(id(600))};`);reject(call(200),1,"23514");
});
test("pagination is bounded, ordered and non-overlapping",()=>{
 sql(`insert into invoices(id,client_id,invoice_number,amount) select gen_random_uuid(),${literal(id(1))},'PAGE-'||n,1 from generate_series(1,27)n;`);
 const a=read(null,1,1),b=read(null,1,2);assert.equal(a.invoices.length,25);assert.equal(a.has_more,true);assert.equal(b.invoices.length,5);
 assert.equal(a.invoices.some(x=>b.invoices.some(y=>y.id===x.id)),false);
 for(const page of [0,10001,null])reject(call(null,page),1,"22023");
});
test("anonymous/service execution and direct invoice writes are not granted",()=>{
 for(const role of ["anon","service_role"])reject(call(200),1,"42501",role);
 reject(`update invoices set status='paid' where id=${literal(id(200))};`);
 assert.equal(sql("select has_function_privilege('authenticated','public.meridian_client_invoices(uuid,integer)','execute');"),"t");
});
test("request role metadata cannot bypass caller ownership and reads change no business state",()=>{
 const before=snapshot();assert.deepEqual(json(`set request.jwt.claim.role='service_role'; ${call(205)}`,1),{invoice:null});read(200);assert.deepEqual(snapshot(),before);
});
test("repeat installation is idempotent and refuses an unrecognized function identity",()=>{
 const before=snapshot();sql(repair);assert.deepEqual(snapshot(),before);
 sql("comment on function public.meridian_client_invoices(uuid,integer) is 'Unrecognized revision';");
 reject(repair,null,"unrecognized function");
});
