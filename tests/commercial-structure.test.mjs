import test from "node:test";
import assert from "node:assert/strict";
import {activationReadiness,agreementSetup,structurePage} from "../lib/commercial-structure.ts";

test("unknown finance or missing approvals cannot become completed activation prerequisites",()=>{
  const value=activationReadiness({proposal:true,agreement:true,finance:null,approval:false});
  assert.equal(value.allRecorded,false);
  assert.equal(value.checks.find(check=>check.key==="finance").state,"unverified");
  assert.equal(value.checks.find(check=>check.key==="approval").state,"pending");
  assert.equal(activationReadiness({proposal:true,agreement:true,finance:true,approval:true}).allRecorded,true);
});
test("agreement preparation validates review fields without inventing recipient or acceptance evidence",()=>{
  assert.deepEqual(agreementSetup({title:" Website agreement ",version:" 1.0 ",documentName:"scope.pdf"}),{ok:true,draft:{title:"Website agreement",version:"1.0",documentName:"scope.pdf"}});
  for(const patch of [{title:"a"},{version:""},{documentName:"../scope.pdf"},{documentName:"folder\\scope.pdf"}])assert.equal(agreementSetup({title:"Website agreement",version:"1",documentName:"",...patch}).ok,false);
});
test("workspace pagination rejects malformed or excessive page values",()=>{
  for(const page of ["0","-1","Infinity","1.5",["1","2"]])assert.equal(structurePage(page),1);
  assert.equal(structurePage("1000000"),10000);
});
