"use client";
import Link from "next/link";
import {useState} from "react";
import {agreementSetup} from "@/lib/commercial-structure";

export default function AgreementPreparation({proposal}:{proposal:{id:string;proposal_number:string;title:string;status:string}}){
  const [title,setTitle]=useState((proposal.title.replace(/\s+proposal$/i,"")+" agreement").slice(0,180));
  const [version,setVersion]=useState("1.0");
  const [documentName,setDocumentName]=useState("");
  const [error,setError]=useState("");
  const [review,setReview]=useState<{title:string;version:string;documentName:string}|null>(null);
  const input="mt-2 w-full rounded-lg border border-line bg-white px-3 py-3 text-sm";
  const source=<p className="text-sm text-gray">Source proposal: <Link href={`/admin/proposals/${proposal.id}`} className="font-semibold text-accent">{proposal.proposal_number}</Link></p>;
  if(review)return <section className="rounded-2xl border border-line bg-white p-6 sm:p-8"><h2 className="font-serif text-2xl">Review agreement setup</h2><div className="mt-4">{source}</div><dl className="mt-6 grid gap-5 sm:grid-cols-2"><div><dt className="text-xs text-gray">Agreement title</dt><dd className="mt-1 break-words font-semibold">{review.title}</dd></div><div><dt className="text-xs text-gray">Version label</dt><dd className="mt-1">{review.version}</dd></div><div><dt className="text-xs text-gray">Planned document</dt><dd className="mt-1 break-words">{review.documentName||"Document to be selected"}</dd></div></dl><p role="status" className="mt-6 rounded-xl bg-pale p-4 text-sm leading-6">This setup has not been saved or issued. No document has been uploaded and nothing has been sent to the client.</p><div className="mt-5 flex flex-wrap gap-3"><button type="button" onClick={()=>setReview(null)} className="rounded-lg border border-line px-4 py-3 text-sm font-semibold">Edit setup</button><button type="button" disabled className="rounded-lg bg-navy px-4 py-3 text-sm font-semibold text-white opacity-50">Save agreement draft</button></div><p className="mt-3 text-xs text-gray">Draft saving and issuing are not available yet. Keep this page open to retain your setup.</p></section>;
  return <form className="space-y-5 rounded-2xl border border-line bg-white p-6 sm:p-8" onSubmit={event=>{event.preventDefault();const result=agreementSetup({title,version,documentName});if(!result.ok){setError(result.error);return;}setError("");setReview(result.draft);}}>
    {source}<p className="rounded-xl bg-pale p-4 text-sm leading-6">Prepare the agreement details and review them before saving becomes available. Changes remain on this screen only.</p>{proposal.status!=="accepted"&&<p className="text-sm text-gray">This proposal has not been marked accepted. Acceptance must be confirmed before agreement issue.</p>}
    <label className="block text-sm font-medium">Agreement title<input required minLength={3} maxLength={180} className={input} value={title} onChange={event=>setTitle(event.target.value)}/></label>
    <label className="block text-sm font-medium">Version label<input required maxLength={40} className={input} value={version} onChange={event=>setVersion(event.target.value)}/></label>
    <label className="block text-sm font-medium">Planned document name<input maxLength={200} className={input} value={documentName} onChange={event=>setDocumentName(event.target.value)} aria-describedby="planned-document-help"/></label><p id="planned-document-help" className="text-xs text-gray">Name the document you intend to attach. This does not upload or attach a file.</p>
    {error&&<p role="alert" className="text-sm text-red-800">{error}</p>}<button className="rounded-lg bg-navy px-5 py-3 text-sm font-semibold text-white">Review setup</button>
  </form>;
}
