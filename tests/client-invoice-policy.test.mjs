import test from "node:test";
import assert from "node:assert/strict";
import { parseInvoiceList,parseInvoiceDetail,invoicePage,formatInvoiceMoney,invoiceAmountIsPositive } from "../lib/client-invoice-policy.ts";
import { invoiceId,invoiceHeader,invoiceDetail } from "./invoice-fixture.mjs";

test("invoice pages and response lists are bounded and tied to the requested page",()=>{
  for(const page of ["0","-1","NaN","2.3",["1","2"]])assert.equal(invoicePage(page),1);
  assert.equal(invoicePage("99999"),10000);
  assert.equal(parseInvoiceList({invoices:[invoiceHeader],has_more:false,page:1},1).invoices.length,1);
  for(const value of [{invoices:Array(26).fill(invoiceHeader),has_more:false,page:1},{invoices:[],has_more:"yes",page:1},{invoices:[],has_more:false,page:2}])assert.equal(parseInvoiceList(value,1),null);
});
test("invoice details retain exact decimal strings and remove unknown/internal fields",()=>{
  const input=invoiceDetail();input.invoice.internal_secret="hidden";input.payments[0].provider_reference="hidden";
  const result=parseInvoiceDetail(input,invoiceId);assert.equal(result.ok,true);
  assert.equal(result.data.paid_total,"0.30");assert.equal(result.data.balance_due,"999.80");
  assert.equal(JSON.stringify(result).includes("hidden"),false);
});
test("missing invoices remain distinct from malformed or mismatched responses",()=>{
  assert.deepEqual(parseInvoiceDetail({invoice:null},invoiceId),{ok:true,data:null});
  assert.equal(parseInvoiceDetail(invoiceDetail(),"00000000-0000-4000-8000-000000000999").ok,false);
  for(const value of [null,[],{}, {invoice:invoiceHeader}])assert.equal(parseInvoiceDetail(value,invoiceId).ok,false);
});
test("draft and unissued invoices cannot be rendered from an invalid provider response",()=>{
  for(const patch of [{status:"draft"},{status:" DRAFT "},{status:"pending_approval"},{issued_at:null},{issued_at:"not-a-date"}]){
    const value=invoiceDetail();Object.assign(value.invoice,patch);assert.equal(parseInvoiceDetail(value,invoiceId).ok,false);
  }
});
test("invalid amounts, currency and unbounded histories fail closed",()=>{
  for(const balance_due of [1,"1e5","NaN","-1","Infinity"]){const value=invoiceDetail();value.balance_due=balance_due;assert.equal(parseInvoiceDetail(value,invoiceId).ok,false);}
  const value=invoiceDetail();value.invoice.currency="not-currency";assert.equal(parseInvoiceDetail(value,invoiceId).ok,false);
  const large=invoiceDetail();large.items=Array(201).fill(large.items[0]);assert.equal(parseInvoiceDetail(large,invoiceId).ok,false);
});

test("invoice display preserves large decimal values without binary rounding",()=>{
  assert.match(formatInvoiceMoney("999999999999999999.99","NGN"),/999,999,999,999,999,999\.99/);
  assert.match(formatInvoiceMoney("999.995","NGN"),/1,000\.00/);
  assert.match(formatInvoiceMoney("0.30","NGN"),/0\.30/);
});
test("invoice visibility checks preserve exact positive decimal strings",()=>{
  assert.equal(invoiceAmountIsPositive("9007199254740993.01"),true);
  assert.equal(invoiceAmountIsPositive("0.000000000001"),true);
  assert.equal(invoiceAmountIsPositive("0.000"),false);
  for(const value of [null,"-0.01","1e20","not-an-amount"])assert.equal(invoiceAmountIsPositive(value),false);
});
