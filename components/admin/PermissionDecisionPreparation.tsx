"use client";

import { useState, type FormEvent } from "react";
import { permissionDecisionEligibility, preparePermissionDecision, type PermissionDecision } from "@/lib/permission-decision-preparation-policy";

export default function PermissionDecisionPreparation({
  requesterId,
  approverId,
  reviewerId,
  status,
  scopeDescription,
  requestedDuration,
}: {
  requesterId: string;
  approverId: string | null;
  reviewerId: string;
  status: string;
  scopeDescription: string;
  requestedDuration: string;
}) {
  const [decision, setDecision] = useState<PermissionDecision | null>(null);
  const [reason, setReason] = useState("");
  const [scopeReviewed, setScopeReviewed] = useState(false);
  const [durationReviewed, setDurationReviewed] = useState(false);
  const [error, setError] = useState("");
  const [reviewing, setReviewing] = useState(false);
  const eligibility = permissionDecisionEligibility({ requesterId, approverId, reviewerId, status });

  function review(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const result = preparePermissionDecision({ eligible: eligibility.eligible, decision, reason, scopeReviewed, durationReviewed });
    if (!result.ok) {
      setError(result.error);
      setReviewing(false);
      return;
    }
    setError("");
    setDecision(result.draft.decision);
    setReason(result.draft.reason);
    setReviewing(true);
  }

  if (!eligibility.eligible) {
    return <section className="rounded-2xl border border-amber-300 bg-amber-50 p-5 sm:p-7" aria-labelledby="permission-decision-heading">
      <h2 id="permission-decision-heading" className="font-serif text-2xl text-navy">Decision preparation unavailable</h2>
      <p className="mt-3 text-sm leading-7 text-gray">{eligibility.reason}</p>
      <p className="mt-3 text-sm leading-7 text-gray">A request or proposed decision does not grant access. The approved review chain, grant issuance and audit transaction are not connected here.</p>
    </section>;
  }

  return <section className="rounded-2xl border border-line bg-white p-5 sm:p-7" aria-labelledby="permission-decision-heading">
    <h2 id="permission-decision-heading" className="font-serif text-2xl text-navy">Prepare an access decision</h2>
    <p className="mt-3 text-sm leading-7 text-gray">Prepare a reasoned recommendation as the assigned approver. This stays in this page only. It will not approve the request, issue a grant, change access or create an audit record.</p>
    {reviewing ? <>
      <p role="status" className="mt-5 rounded-xl border border-amber-300 bg-amber-50 p-4 text-sm leading-6">Local review only: no decision was recorded and access did not change.</p>
      <dl className="mt-5 grid gap-4 rounded-xl border border-line p-5 text-sm">
        <div><dt className="text-xs text-gray">Proposed decision</dt><dd className="mt-1 font-semibold">{decision === "approve" ? "Approve request" : "Decline request"}</dd></div>
        <div><dt className="text-xs text-gray">Reason</dt><dd className="mt-1 whitespace-pre-wrap break-words">{reason.trim()}</dd></div>
        <div><dt className="text-xs text-gray">Scope review</dt><dd className="mt-1 font-semibold">{scopeReviewed ? `Reviewed: ${scopeDescription}` : "Not confirmed"}</dd></div>
        <div><dt className="text-xs text-gray">Requested window review</dt><dd className="mt-1 font-semibold">{durationReviewed ? `Reviewed: ${requestedDuration}` : "Not confirmed"}</dd></div>
      </dl>
      <div className="mt-5 flex flex-wrap gap-3"><button type="button" onClick={() => setReviewing(false)} className="rounded-xl border border-line px-4 py-3 text-sm font-semibold">Edit preparation</button><button type="button" disabled className="rounded-xl bg-navy px-4 py-3 text-sm font-semibold text-white opacity-50">Record decision unavailable</button></div>
    </> : <form onSubmit={review} className="mt-5 space-y-5">
      {error && <p role="alert" className="text-sm text-red-700">{error}</p>}
      <fieldset><legend className="text-sm font-semibold">Proposed decision</legend><div className="mt-3 grid gap-3 sm:grid-cols-2"><label className="flex cursor-pointer items-start gap-3 rounded-xl border border-line p-4 text-sm"><input type="radio" name="permission-decision" value="approve" checked={decision === "approve"} onChange={() => setDecision("approve")} className="mt-1 size-4 accent-navy"/><span><strong>Approve request</strong><span className="mt-1 block text-gray">Recommendation only; approval will not create effective access.</span></span></label><label className="flex cursor-pointer items-start gap-3 rounded-xl border border-line p-4 text-sm"><input type="radio" name="permission-decision" value="decline" checked={decision === "decline"} onChange={() => setDecision("decline")} className="mt-1 size-4 accent-navy"/><span><strong>Decline request</strong><span className="mt-1 block text-gray">Record a reason for the proposed outcome.</span></span></label></div></fieldset>
      <div><label htmlFor="permission-decision-reason" className="text-sm font-semibold">Decision reason</label><textarea id="permission-decision-reason" required minLength={10} maxLength={1000} rows={5} value={reason} onChange={event => setReason(event.target.value)} className="mt-2 block w-full rounded-xl border border-line bg-white px-4 py-3 text-sm text-navy outline-none focus:border-accent focus:ring-2 focus:ring-accent/20" aria-describedby="permission-decision-reason-help"/><p id="permission-decision-reason-help" className="mt-2 text-xs leading-5 text-gray">10–1000 characters. Explain the scope and why this outcome is appropriate.</p></div>
      <fieldset className="space-y-3 rounded-xl border border-line p-4"><legend className="px-1 text-sm font-semibold">Review the requested grant boundaries</legend>
        <label className="flex items-start gap-3 text-sm leading-6"><input type="checkbox" checked={scopeReviewed} onChange={event => setScopeReviewed(event.target.checked)} className="mt-1 size-4 accent-navy"/><span>I reviewed the exact permission and scope: <strong className="break-words">{scopeDescription}</strong></span></label>
        <label className="flex items-start gap-3 text-sm leading-6"><input type="checkbox" checked={durationReviewed} onChange={event => setDurationReviewed(event.target.checked)} className="mt-1 size-4 accent-navy"/><span>I reviewed the requested start and expiry: <strong className="break-words">{requestedDuration}</strong>. Missing dates still require an explicit policy decision.</span></label>
      </fieldset>
      <button type="submit" className="rounded-xl bg-navy px-4 py-3 text-sm font-semibold text-white">Review proposed decision</button>
    </form>}
  </section>;
}
