"use client";

import Link from "next/link";
import { useState } from "react";
import type { CommercialReview as Review } from "@/lib/client-commercial-policy";
import DocumentOpenButton from "@/components/portal/DocumentOpenButton";
import StatusBadge from "@/components/portal/StatusBadge";

function Terms({ value }: { value: unknown }) {
  if (value === null || value === undefined || value === "") return <p className="text-sm text-gray">Not specified.</p>;
  if (typeof value === "string") return <p className="whitespace-pre-wrap text-sm leading-7 text-gray">{value}</p>;
  if (Array.isArray(value) && value.every(item => typeof item === "string")) return <ul className="list-disc space-y-2 pl-5 text-sm leading-6 text-gray">{value.map((item, index) => <li key={index}>{item}</li>)}</ul>;
  return <pre className="overflow-x-auto whitespace-pre-wrap break-words rounded-xl bg-pale p-4 text-xs leading-6 text-navy">{JSON.stringify(value, null, 2)}</pre>;
}

export default function CommercialReview({ review }: { review: Review }) {
  const [note, setNote] = useState("");
  const [prepared, setPrepared] = useState<string | null>(null);
  const [error, setError] = useState("");
  const document = review.document;
  const path = document.kind === "proposal" ? "/portal/proposals" : "/portal/agreements";
  function prepareNote() {
    const value = note.trim();
    if (value.length < 8 || value.length > 4000) { setError("Write a question or requested change in 8–4,000 characters."); return; }
    setPrepared(value); setError("");
  }

  return <div className="space-y-6">
    <Link href={path} className="text-sm font-semibold text-accent underline underline-offset-4">Back to {document.kind === "proposal" ? "proposals" : "agreements"}</Link>
    <section className="rounded-2xl border border-line bg-white p-5 sm:p-8">
      <div className="flex flex-wrap items-start justify-between gap-4"><div><p className="text-xs font-semibold uppercase tracking-[0.12em] text-accent">{document.number}</p><h1 className="mt-2 font-serif text-3xl text-navy sm:text-4xl">{document.title}</h1>{document.version_label && <p className="mt-2 text-sm text-gray">Version {document.version_label}</p>}</div><StatusBadge status={document.status} /></div>
      {document.issued_at && <p className="mt-4 text-xs text-gray">Issued {new Date(document.issued_at).toLocaleDateString("en-GB", { timeZone: "UTC" })}</p>}
      {document.kind === "proposal" ? <div className="mt-7 space-y-7 border-t border-line pt-6">
        {document.summary && <section><h2 className="mb-3 font-serif text-2xl text-navy">Overview</h2><Terms value={document.summary} /></section>}
        <section><h2 className="mb-3 font-serif text-2xl text-navy">Scope</h2><Terms value={document.scope} /></section>
        <section><h2 className="mb-3 font-serif text-2xl text-navy">Deliverables</h2><Terms value={document.deliverables} /></section>
        <section><h2 className="mb-3 font-serif text-2xl text-navy">Exclusions</h2><Terms value={document.exclusions} /></section>
        <div className="rounded-xl bg-pale p-4"><p className="text-sm font-semibold text-navy">Quoted total</p><p className="mt-2 text-lg text-navy">{document.amount !== null && document.amount !== undefined ? `${document.currency ?? ""} ${document.amount}` : "Not specified"}</p>{document.expires_at && <p className="mt-2 text-xs text-gray">Valid until {new Date(document.expires_at).toLocaleString("en-GB", { timeZone: "UTC", timeZoneName: "short" })}</p>}</div>
      </div> : <div className="mt-6 border-t border-line pt-6"><h2 className="mb-3 font-serif text-2xl text-navy">Agreement document</h2>{review.document_link ? <DocumentOpenButton documentId={review.document_link.document_id ?? document.id} mediaFileId={review.document_link.media_file_id} /> : <p className="text-sm leading-6 text-gray">Document access is currently unavailable. Contact Meridian for a copy before recording your acceptance.</p>}</div>}
    </section>

    <section className="rounded-2xl border border-amber-300 bg-amber-50 p-5 sm:p-7" aria-labelledby="commercial-response-heading"><h2 id="commercial-response-heading" className="font-serif text-2xl text-navy">Prepare a question or requested change</h2>
      <p className="mt-3 text-sm leading-7 text-gray">This draft stays in this page only. It is not sent or recorded, and it does not accept, decline or change this {document.kind}. Online responses remain disabled until the exact-version transaction, authorization, legal acceptance and audit checks are verified.</p>
      {prepared !== null ? <div className="mt-5 space-y-4"><p role="status" className="text-sm font-semibold text-navy">Local response draft prepared · not sent or recorded</p><blockquote className="whitespace-pre-wrap rounded-xl border border-line bg-white p-4 text-sm leading-7 text-gray">{prepared}</blockquote><button type="button" onClick={() => { setNote(prepared); setPrepared(null); }} className="rounded-xl border border-line bg-white px-4 py-3 text-sm font-semibold text-navy">Edit local draft</button></div> : <div className="mt-5"><label className="block text-sm font-semibold text-navy">Question or requested change<textarea value={note} onChange={event => setNote(event.target.value)} maxLength={4000} rows={4} className="input mt-2 min-h-28" /></label>{error && <p role="alert" className="mt-3 text-sm text-red-800">{error}</p>}<div className="mt-4 flex flex-wrap items-center gap-4"><button type="button" onClick={prepareNote} className="min-h-11 rounded-xl border border-line bg-white px-4 py-2 text-sm font-semibold text-navy">Review local draft</button><Link href="/portal/support/new" className="text-sm font-semibold text-accent underline underline-offset-4">Ask Meridian about this document</Link></div></div>}
    </section>
    <section role="status" className="rounded-2xl border border-line bg-white p-5 sm:p-7"><h2 className="font-serif text-2xl text-navy">Recorded response history</h2><p className="mt-3 text-sm leading-7 text-gray">Response history is not connected in this build. Check with Meridian before relying on any acceptance, decline or change request.</p></section>
  </div>;
}
