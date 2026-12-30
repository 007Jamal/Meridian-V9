"use client";

import { useState, type FormEvent } from "react";
import { reviewProposalChangePreparation, type ProposalChangePreparation as ChangeDraft } from "@/lib/proposal-change-preparation-policy";

const input = "mt-2 block w-full rounded-xl border border-line bg-white px-4 py-3 text-sm text-navy";

export default function ProposalChangePreparation({ proposalNumber }: { proposalNumber: string }) {
  const [clientRequestSummary, setClientRequestSummary] = useState("");
  const [revisedScopeSummary, setRevisedScopeSummary] = useState("");
  const [clientResponse, setClientResponse] = useState("");
  const [internalRationale, setInternalRationale] = useState("");
  const [nextAction, setNextAction] = useState("");
  const [draft, setDraft] = useState<ChangeDraft | null>(null);
  const [error, setError] = useState("");
  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const result = reviewProposalChangePreparation({ clientRequestSummary, revisedScopeSummary, clientResponse, internalRationale, nextAction });
    if (!result.ok) { setError(result.error); return; }
    setError(""); setDraft(result.draft);
  }
  return <section className="rounded-2xl border border-line bg-white p-5 sm:p-7">
    <h2 className="font-serif text-2xl">Prepare a response to requested changes</h2>
    <p className="mt-3 text-sm leading-6 text-gray">The source proposal is {proposalNumber}. The Admin view has not loaded the client’s response note. Enter only a summary verified from its authorized source. This plan does not change the issued proposal.</p>
    {draft ? <div className="mt-5 space-y-5">
      <p role="status" className="rounded-xl bg-pale p-4 text-sm leading-6">Local preparation only. Nothing was saved, sent, approved or reissued.</p>
      <dl className="space-y-4 text-sm">
        <div><dt className="text-xs font-semibold text-gray">Verified client request summary</dt><dd className="mt-1 whitespace-pre-wrap">{draft.clientRequestSummary}</dd></div>
        <div><dt className="text-xs font-semibold text-gray">Proposed scope response</dt><dd className="mt-1 whitespace-pre-wrap">{draft.revisedScopeSummary}</dd></div>
        <div><dt className="text-xs font-semibold text-gray">Client-facing response</dt><dd className="mt-1 whitespace-pre-wrap">{draft.clientResponse}</dd></div>
        <div><dt className="text-xs font-semibold text-gray">Internal rationale</dt><dd className="mt-1 whitespace-pre-wrap">{draft.internalRationale}</dd></div>
        <div><dt className="text-xs font-semibold text-gray">Next action</dt><dd className="mt-1 whitespace-pre-wrap">{draft.nextAction}</dd></div>
      </dl>
      <button type="button" onClick={() => setDraft(null)} className="min-h-11 rounded-xl border border-line px-4 py-2 text-sm font-semibold">Edit preparation</button>
    </div> : <form onSubmit={submit} className="mt-5 space-y-4">
      <label className="block text-sm font-medium">Verified client request summary<textarea required minLength={8} maxLength={2000} rows={3} value={clientRequestSummary} onChange={event => setClientRequestSummary(event.target.value)} className={input} /></label>
      <label className="block text-sm font-medium">Proposed scope response<textarea required minLength={8} maxLength={3000} rows={4} value={revisedScopeSummary} onChange={event => setRevisedScopeSummary(event.target.value)} className={input} /></label>
      <label className="block text-sm font-medium">Client-facing response<textarea required minLength={8} maxLength={2000} rows={3} value={clientResponse} onChange={event => setClientResponse(event.target.value)} className={input} /></label>
      <label className="block text-sm font-medium">Internal rationale<textarea required minLength={8} maxLength={2000} rows={3} value={internalRationale} onChange={event => setInternalRationale(event.target.value)} className={input} /></label>
      <label className="block text-sm font-medium">Next action<textarea required minLength={5} maxLength={300} rows={2} value={nextAction} onChange={event => setNextAction(event.target.value)} className={input} /></label>
      {error && <p role="alert" className="text-sm text-red-800">{error}</p>}
      <button type="submit" className="min-h-11 rounded-xl bg-navy px-4 py-2 text-sm font-semibold text-white">Review response plan</button>
    </form>}
  </section>;
}
