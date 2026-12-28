"use client";

import Link from "next/link";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { commercialActions, type CommercialAction, type CommercialReview as Review } from "@/lib/client-commercial-policy";
import DocumentOpenButton from "@/components/portal/DocumentOpenButton";
import StatusBadge from "@/components/portal/StatusBadge";

function Terms({ value }: { value: unknown }) {
  if (value === null || value === undefined || value === "") return <p className="text-sm text-gray">Not specified.</p>;
  if (typeof value === "string") return <p className="whitespace-pre-wrap text-sm leading-7 text-gray">{value}</p>;
  if (Array.isArray(value) && value.every(item => typeof item === "string")) return <ul className="list-disc space-y-2 pl-5 text-sm leading-6 text-gray">{value.map((item, index) => <li key={index}>{item}</li>)}</ul>;
  return <pre className="overflow-x-auto whitespace-pre-wrap break-words rounded-xl bg-pale p-4 text-xs leading-6 text-navy">{JSON.stringify(value, null, 2)}</pre>;
}

export default function CommercialReview({ review }: { review: Review }) {
  const router = useRouter();
  const [note, setNote] = useState("");
  const [accepted, setAccepted] = useState(false);
  const [pending, setPending] = useState(false);
  const [declining, setDeclining] = useState<CommercialAction | null>(null);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const [conflict, setConflict] = useState(false);
  const document = review.document;
  const path = document.kind === "proposal" ? "/portal/proposals" : "/portal/agreements";
  const canRespond = review.response_service_available && Boolean(review.version) && review.actions.length > 0 && !conflict && !message;

  async function respond(action: CommercialAction) {
    if (!canRespond || pending) return;
    const next = commercialActions[action].status;
    if (next === "accepted" && !accepted) { setError("Confirm that you reviewed this version before accepting."); return; }
    if (["questions", "changes_requested"].includes(next) && !note.trim()) { setError("Describe your question or requested changes below."); return; }
    setPending(true); setError(""); setDeclining(null);
    try {
      const response = await fetch("/api/client/commercial", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ id: document.id, action, version: review.version, note, accept: accepted }) });
      const result = await response.json().catch(() => null);
      if (!response.ok) {
        if (response.status === 409) setConflict(true);
        throw new Error(typeof result?.error === "string" ? result.error : "Your response could not be confirmed. Reload the document before trying again.");
      }
      if (!result?.data?.response_id) throw new Error("Your response could not be confirmed. Reload the document before trying again.");
      setMessage("Your response has been recorded. Meridian will follow up with the next step.");
      setNote(""); setAccepted(false); router.refresh();
    } catch (cause) { setError(cause instanceof Error ? cause.message : "Your response could not be confirmed. Please try again."); }
    finally { setPending(false); }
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

    {!review.response_service_available && <section role="status" className="rounded-2xl border border-line bg-white p-5"><p className="text-sm leading-6 text-gray">Online responses are temporarily unavailable. You can contact Meridian about this document.</p><Link href="/portal/messages" className="mt-3 inline-block text-sm font-semibold text-accent underline">Open messages</Link></section>}

    {canRespond && <section className="rounded-2xl border border-line bg-white p-5 sm:p-8" aria-labelledby="commercial-response-heading"><h2 id="commercial-response-heading" className="font-serif text-2xl text-navy">Your response</h2>
      <label className="mt-5 block text-sm text-navy">Questions, requested changes or an optional note<textarea value={note} onChange={event => setNote(event.target.value)} maxLength={4000} rows={4} className="input mt-2 min-h-28" disabled={pending} /></label>
      {review.actions.some(action => commercialActions[action].status === "accepted") && <label className="mt-5 flex items-start gap-3 text-sm leading-6 text-navy"><input type="checkbox" checked={accepted} onChange={event => setAccepted(event.target.checked)} disabled={pending} className="mt-1" /><span>I have reviewed this version and want to record my acceptance.</span></label>}
      <div className="mt-6 flex flex-wrap gap-3">{review.actions.map(action => <button key={action} type="button" disabled={pending} onClick={() => commercialActions[action].status === "declined" ? setDeclining(action) : void respond(action)} className="min-h-11 rounded-xl border border-line px-4 py-2 text-sm font-semibold text-navy hover:bg-pale disabled:opacity-50">{pending ? "Please wait…" : commercialActions[action].label}</button>)}</div>
      {declining && <div role="group" aria-label="Confirm decline" className="mt-5 rounded-xl border border-line bg-pale p-4"><p className="text-sm text-navy">Record your decision to decline this {document.kind}?</p><div className="mt-3 flex gap-4"><button type="button" disabled={pending} onClick={() => void respond(declining)} className="min-h-10 text-sm font-semibold text-red-700">Confirm decline</button><button type="button" onClick={() => setDeclining(null)} className="min-h-10 text-sm text-navy">Cancel</button></div></div>}
    </section>}
    {error && <section role="alert" className="rounded-xl border border-line bg-white p-4 text-sm text-red-700"><p>{error}</p>{conflict && <button type="button" className="mt-3 min-h-10 font-semibold text-accent underline" onClick={() => window.location.reload()}>Reload current document</button>}</section>}
    {message && <p role="status" className="rounded-xl border border-line bg-white p-4 text-sm text-green-800">{message}</p>}
    <section className="rounded-2xl border border-line bg-white p-5 sm:p-8"><h2 className="font-serif text-2xl text-navy">Response history</h2>{review.responses.length ? <ol className="mt-5 divide-y divide-line">{review.responses.map(response => <li key={response.id} className="py-4"><p className="text-sm font-semibold text-navy">{commercialActions[response.action].label}</p><p className="mt-1 text-xs text-gray">{new Date(response.created_at).toLocaleString("en-GB", { timeZone: "UTC", timeZoneName: "short" })}</p>{response.note && <p className="mt-3 whitespace-pre-wrap text-sm leading-6 text-gray">{response.note}</p>}</li>)}</ol> : <p className="mt-3 text-sm text-gray">{review.response_service_available ? "No responses recorded yet." : "Response history is temporarily unavailable."}</p>}</section>
  </div>;
}
