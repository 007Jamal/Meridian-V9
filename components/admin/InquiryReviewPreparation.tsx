"use client";

import { useState } from "react";
import { prepareInquiryReview } from "@/lib/inquiry-policy";

type InquiryReviewDraft = {
  clientMessage: string;
  internalExplanation: string;
  reasonCode: string;
  nextAction: string;
};

const field = "mt-2 w-full rounded-lg border border-line bg-white px-3 py-3 text-sm";

export default function InquiryReviewPreparation() {
  const [clientMessage, setClientMessage] = useState("");
  const [internalExplanation, setInternalExplanation] = useState("");
  const [reasonCode, setReasonCode] = useState("");
  const [nextAction, setNextAction] = useState("");
  const [draft, setDraft] = useState<InquiryReviewDraft | null>(null);
  const [error, setError] = useState("");

  function review(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const result = prepareInquiryReview({ clientMessage, internalExplanation, reasonCode, nextAction });
    if (!result.ok) { setError(result.error); return; }
    setError("");
    setDraft(result.draft);
  }

  return <section className="rounded-2xl border border-line bg-white p-6">
    <h2 className="font-serif text-2xl">Prepare a review update</h2>
    <p className="mt-2 text-sm leading-6 text-gray">Write a client update and internal next step for review. The recorded enquiry status is shown above and cannot be changed here.</p>
    {draft ? <div className="mt-5 space-y-5">
      <p role="status" className="rounded-xl bg-pale p-4 text-sm leading-6">This is a local preparation only. Nothing has been saved, sent, audited or transitioned.</p>
      <dl className="space-y-4 text-sm">
        <div><dt className="text-xs font-semibold text-gray">Client update</dt><dd className="mt-1 whitespace-pre-wrap break-words">{draft.clientMessage || "No client update prepared."}</dd></div>
        <div><dt className="text-xs font-semibold text-gray">Internal explanation</dt><dd className="mt-1 whitespace-pre-wrap break-words">{draft.internalExplanation || "No internal explanation prepared."}</dd></div>
        <div><dt className="text-xs font-semibold text-gray">Reason</dt><dd className="mt-1 whitespace-pre-wrap break-words">{draft.reasonCode || "No reason recorded in this preparation."}</dd></div>
        <div><dt className="text-xs font-semibold text-gray">Next action</dt><dd className="mt-1 whitespace-pre-wrap break-words">{draft.nextAction}</dd></div>
      </dl>
      <div className="flex flex-wrap gap-3"><button type="button" onClick={() => setDraft(null)} className="rounded-xl border border-line px-4 py-3 text-sm font-semibold">Edit preparation</button><button type="button" disabled className="rounded-xl bg-navy px-4 py-3 text-sm font-semibold text-white opacity-50">Save review update</button></div>
      <p className="text-xs text-gray">Saving and status transitions are unavailable until their workflow is verified.</p>
    </div> : <form onSubmit={review} className="mt-5 space-y-5">
      {error && <p role="alert" className="text-sm text-red-800">{error}</p>}
      <label className="block text-sm font-medium">Client update <span className="font-normal text-gray">(optional)</span><textarea value={clientMessage} onChange={event => setClientMessage(event.target.value)} maxLength={2000} rows={3} className={field} /></label>
      <label className="block text-sm font-medium">Internal explanation <span className="font-normal text-gray">(optional)</span><textarea value={internalExplanation} onChange={event => setInternalExplanation(event.target.value)} maxLength={4000} rows={3} className={field} /></label>
      <div className="grid gap-5 sm:grid-cols-[minmax(0,1fr)_minmax(0,2fr)]">
        <label className="block text-sm font-medium">Reason <span className="font-normal text-gray">(optional)</span><input value={reasonCode} onChange={event => setReasonCode(event.target.value)} maxLength={120} className={field} /></label>
        <label className="block text-sm font-medium">Next action<textarea required value={nextAction} onChange={event => setNextAction(event.target.value)} minLength={5} maxLength={300} rows={2} className={field} /></label>
      </div>
      <button type="submit" className="rounded-xl bg-navy px-5 py-3 text-sm font-semibold text-white">Review update</button>
    </form>}
  </section>;
}
