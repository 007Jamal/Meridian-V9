"use client";

import { useState, type FormEvent } from "react";
import { reviewAgreementRevisionPreparation, type AgreementRevisionPreparation as RevisionDraft } from "@/lib/agreement-revision-preparation-policy";

const input = "mt-2 block w-full rounded-xl border border-line bg-white px-4 py-3 text-sm text-navy";

export default function AgreementRevisionPreparation({ currentVersion }: { currentVersion: string }) {
  const [proposedVersion, setProposedVersion] = useState("");
  const [clientChangeSummary, setClientChangeSummary] = useState("");
  const [reason, setReason] = useState("");
  const [internalContext, setInternalContext] = useState("");
  const [draft, setDraft] = useState<RevisionDraft | null>(null);
  const [error, setError] = useState("");

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const result = reviewAgreementRevisionPreparation({ currentVersion, proposedVersion, clientChangeSummary, reason, internalContext });
    if (!result.ok) { setError(result.error); return; }
    setError("");
    setDraft(result.draft);
  }

  return <section className="rounded-2xl border border-line bg-white p-6">
    <h2 className="font-serif text-xl">Prepare a revision</h2>
    <p className="mt-3 text-sm leading-6 text-gray">The issued version stays unchanged. Prepare the next version and explain its client impact before a controlled revision workflow is connected.</p>
    {draft ? <div className="mt-5 space-y-4">
      <p role="status" className="rounded-xl bg-pale p-4 text-sm leading-6">Local preparation only. No document was uploaded, no version was issued, and the client was not notified.</p>
      <dl className="space-y-4 text-sm">
        <div><dt className="text-xs font-semibold text-gray">Existing issued version</dt><dd className="mt-1">{draft.currentVersion}</dd></div>
        <div><dt className="text-xs font-semibold text-gray">Proposed version</dt><dd className="mt-1">{draft.proposedVersion}</dd></div>
        <div><dt className="text-xs font-semibold text-gray">Client-facing change summary</dt><dd className="mt-1 whitespace-pre-wrap">{draft.clientChangeSummary}</dd></div>
        <div><dt className="text-xs font-semibold text-gray">Reason</dt><dd className="mt-1 whitespace-pre-wrap">{draft.reason}</dd></div>
        <div><dt className="text-xs font-semibold text-gray">Internal context</dt><dd className="mt-1 whitespace-pre-wrap">{draft.internalContext || "None prepared"}</dd></div>
      </dl>
      <button type="button" onClick={() => setDraft(null)} className="min-h-11 rounded-xl border border-line px-4 py-2 text-sm font-semibold">Edit preparation</button>
    </div> : <form onSubmit={submit} className="mt-5 space-y-4">
      <p className="text-xs text-gray">Current issued version: <span className="font-semibold text-navy">{currentVersion}</span></p>
      <label className="block text-sm font-medium">Proposed version<input aria-label="Proposed agreement version" required maxLength={40} value={proposedVersion} onChange={event => setProposedVersion(event.target.value)} className={input} /></label>
      <label className="block text-sm font-medium">Client-facing change summary<textarea required minLength={8} maxLength={2000} rows={3} value={clientChangeSummary} onChange={event => setClientChangeSummary(event.target.value)} className={input} /></label>
      <label className="block text-sm font-medium">Reason for revision<textarea required minLength={8} maxLength={1000} rows={3} value={reason} onChange={event => setReason(event.target.value)} className={input} /></label>
      <label className="block text-sm font-medium">Internal context <span className="font-normal text-gray">(optional, not for the client)</span><textarea aria-label="Internal context" maxLength={2000} rows={3} value={internalContext} onChange={event => setInternalContext(event.target.value)} className={input} /></label>
      {error && <p role="alert" className="text-sm text-red-800">{error}</p>}
      <button type="submit" className="min-h-11 rounded-xl bg-navy px-4 py-2 text-sm font-semibold text-white">Review revision</button>
    </form>}
  </section>;
}
