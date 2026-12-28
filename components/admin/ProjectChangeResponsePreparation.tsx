"use client";

import { useState, type FormEvent } from "react";
import { prepareProjectChangeResponse, type ProjectChangeResponseDraft } from "@/lib/project-change-response-preparation-policy";
import { projectChangeRequestsForResponse } from "@/lib/admin-change-request-policy";

type RequestOption = { id: string; title: string; status: string };
const field = "mt-2 block w-full rounded-xl border border-line bg-white px-4 py-3 text-sm text-navy outline-none focus:border-accent focus:ring-2 focus:ring-accent/20";
const directions = {
  request_information: "Request more information",
  prepare_revised_scope: "Prepare a revised scope for review",
  explain_constraints: "Explain constraints and options",
} as const;

export default function ProjectChangeResponsePreparation({ requests }: { requests: RequestOption[] }) {
  const eligibleRequests = projectChangeRequestsForResponse(requests);
  const [requestId, setRequestId] = useState(eligibleRequests[0]?.id ?? "");
  const [direction, setDirection] = useState<ProjectChangeResponseDraft["direction"]>("request_information");
  const [clientExplanation, setClientExplanation] = useState("");
  const [internalRationale, setInternalRationale] = useState("");
  const [nextAction, setNextAction] = useState("");
  const [draft, setDraft] = useState<ProjectChangeResponseDraft | null>(null);
  const [error, setError] = useState("");

  function review(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const result = prepareProjectChangeResponse({ requestIds: eligibleRequests.map(request => request.id), requestId, direction, clientExplanation, internalRationale, nextAction });
    if (!result.ok) { setError(result.error); setDraft(null); return; }
    setError("");
    setDraft(result.draft);
  }

  const selected = eligibleRequests.find(request => request.id === draft?.requestId);
  if (!eligibleRequests.length) return null;
  return <section aria-labelledby="change-response-preparation-heading" className="rounded-2xl border border-line bg-white p-5 sm:p-6">
    <h2 id="change-response-preparation-heading" className="font-serif text-2xl text-navy">Prepare a client response</h2>
    <p className="mt-2 text-sm leading-6 text-gray">Keep the explanation, internal rationale and next action together for review. This stays in this browser session and does not approve the request, change scope, set price or dates, notify the client, or save a response.</p>
    {draft ? <>
      <p role="status" className="mt-4 rounded-xl border border-amber-300 bg-amber-50 p-4 text-sm leading-6">Local preparation only. No response or delivery decision was saved.</p>
      <dl className="mt-4 grid gap-4 rounded-xl border border-line p-4 text-sm"><div><dt className="text-xs text-gray">Change request</dt><dd className="mt-1 font-semibold">{selected?.title ?? "Request no longer in this page"} · {selected?.status ?? "status unavailable"}</dd></div><div><dt className="text-xs text-gray">Review direction</dt><dd className="mt-1 font-semibold">{directions[draft.direction]}</dd></div><div><dt className="text-xs text-gray">Client explanation draft</dt><dd className="mt-1 whitespace-pre-wrap">{draft.clientExplanation}</dd></div><div><dt className="text-xs text-gray">Internal rationale</dt><dd className="mt-1 whitespace-pre-wrap">{draft.internalRationale}</dd></div><div><dt className="text-xs text-gray">Next action</dt><dd className="mt-1 whitespace-pre-wrap">{draft.nextAction}</dd></div></dl>
      <div className="mt-4 flex flex-wrap gap-3"><button type="button" onClick={() => setDraft(null)} className="rounded-xl border border-line px-4 py-3 text-sm font-semibold">Edit response preparation</button><button type="button" disabled className="rounded-xl bg-navy px-4 py-3 text-sm font-semibold text-white opacity-50">Save or send response unavailable</button></div>
    </> : <form onSubmit={review} className="mt-4 space-y-4">
      {error && <p role="alert" className="text-sm text-red-800">{error}</p>}
      <label className="block text-sm font-semibold">Change request<select required value={requestId} onChange={event => setRequestId(event.target.value)} className={field}>{eligibleRequests.map(request => <option key={request.id} value={request.id}>{request.title} · {request.status}</option>)}</select></label>
      <label className="block text-sm font-semibold">Review direction<select required value={direction} onChange={event => setDirection(event.target.value as ProjectChangeResponseDraft["direction"])} className={field}>{Object.entries(directions).map(([value,label]) => <option key={value} value={value}>{label}</option>)}</select></label>
      <label className="block text-sm font-semibold">Client explanation<textarea required minLength={10} maxLength={2000} rows={3} value={clientExplanation} onChange={event => setClientExplanation(event.target.value)} className={field}/></label>
      <label className="block text-sm font-semibold">Internal rationale<textarea required minLength={10} maxLength={2000} rows={3} value={internalRationale} onChange={event => setInternalRationale(event.target.value)} className={field}/></label>
      <label className="block text-sm font-semibold">Next action<textarea required minLength={3} maxLength={500} rows={2} value={nextAction} onChange={event => setNextAction(event.target.value)} className={field}/></label>
      <button type="submit" className="rounded-xl bg-navy px-4 py-3 text-sm font-semibold text-white">Review response draft</button>
    </form>}
  </section>;
}
