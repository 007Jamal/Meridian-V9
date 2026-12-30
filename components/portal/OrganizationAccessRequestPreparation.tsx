"use client";

import { useState, type FormEvent } from "react";
import { organizationAccessRequestKinds, prepareOrganizationAccessRequest, type OrganizationAccessRequestDraft, type OrganizationAccessRequestKind } from "@/lib/organization-access-request-policy";

const labels: Record<OrganizationAccessRequestKind, string> = {
  invite_member: "Review an invitation for a member",
  remove_member: "Review removing a member's access",
  correct_organization: "Review organization detail changes",
};
const field = "mt-2 block min-h-11 w-full rounded-xl border border-line bg-white px-4 py-3 text-sm text-navy";

export default function OrganizationAccessRequestPreparation({ organizationName }: { organizationName: string }) {
  const [kind, setKind] = useState<OrganizationAccessRequestKind>("invite_member");
  const [targetEmail, setTargetEmail] = useState("");
  const [reason, setReason] = useState("");
  const [draft, setDraft] = useState<OrganizationAccessRequestDraft | null>(null);
  const [error, setError] = useState("");
  const needsEmail = kind === "invite_member" || kind === "remove_member";

  function review(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const result = prepareOrganizationAccessRequest({ kind, targetEmail, reason });
    if (!result.ok) { setError(result.error); setDraft(null); return; }
    setKind(result.draft.kind);
    setTargetEmail(result.draft.targetEmail ?? "");
    setReason(result.draft.reason);
    setError("");
    setDraft(result.draft);
  }

  return <section aria-labelledby="organization-access-request-heading" className="rounded-2xl border border-line bg-white p-6">
    <h2 id="organization-access-request-heading" className="font-serif text-2xl text-navy">Prepare an access or detail request</h2>
    <p className="mt-3 text-sm leading-7 text-gray">This is a structured request for Meridian to review. Active membership does not prove that you can invite or remove members, and this page will not change organization access.</p>
    {draft ? <div className="mt-5 space-y-5">
      <p role="status" className="rounded-xl border border-amber-300 bg-amber-50 p-4 text-sm leading-6">Prepared in this page only. Nothing was saved or sent, and no organization, account or membership changed.</p>
      <dl className="grid gap-4 rounded-xl border border-line p-5 text-sm"><div><dt className="text-gray">Organization</dt><dd className="mt-1 font-semibold text-navy">{organizationName}</dd></div><div><dt className="text-gray">Requested review</dt><dd className="mt-1 font-semibold text-navy">{labels[draft.kind]}</dd></div>{draft.targetEmail && <div><dt className="text-gray">Account email to review</dt><dd className="mt-1 break-all font-semibold text-navy">{draft.targetEmail}</dd></div>}<div><dt className="text-gray">Reason</dt><dd className="mt-1 whitespace-pre-wrap break-words text-navy">{draft.reason}</dd></div></dl>
      <div className="flex flex-wrap gap-3"><button type="button" onClick={() => setDraft(null)} className="rounded-xl border border-line px-4 py-3 text-sm font-semibold">Edit request</button><button type="button" disabled className="rounded-xl bg-navy px-4 py-3 text-sm font-semibold text-white opacity-50">Send request unavailable</button></div>
    </div> : <form onSubmit={review} className="mt-5 space-y-5">
      {error && <p role="alert" className="text-sm text-red-800">{error}</p>}
      <label className="block text-sm font-semibold text-navy">What should Meridian review?<select value={kind} onChange={event => { const next = event.target.value as OrganizationAccessRequestKind; setKind(next); if (next === "correct_organization") setTargetEmail(""); }} className={field}>{organizationAccessRequestKinds.map(value => <option key={value} value={value}>{labels[value]}</option>)}</select></label>
      {needsEmail && <label className="block text-sm font-semibold text-navy">Account email<input type="email" required autoComplete="off" maxLength={254} value={targetEmail} onChange={event => setTargetEmail(event.target.value)} className={field}/><span className="mt-2 block text-xs font-normal leading-5 text-gray">An email match does not establish identity, membership or permission to access this organization.</span></label>}
      <label className="block text-sm font-semibold text-navy">Reason for the review<textarea required minLength={20} maxLength={1000} rows={4} value={reason} onChange={event => setReason(event.target.value)} className={field}/><span className="mt-2 block text-xs font-normal leading-5 text-gray">20–1,000 characters. Avoid passwords, payment details or other sensitive information.</span></label>
      <button type="submit" className="rounded-xl bg-navy px-4 py-3 text-sm font-semibold text-white">Review request</button>
    </form>}
  </section>;
}
