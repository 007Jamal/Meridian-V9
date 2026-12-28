"use client";

import { useState, type FormEvent } from "react";
import { invitationRelationships, invitationRoles, reviewInvitationDraft, type InvitationDraft } from "@/lib/invitation-preparation-policy";

const field = "mt-2 block min-h-11 w-full rounded-xl border border-line bg-white px-4 py-3 text-sm text-navy";
const emptyDraft: InvitationDraft = { email: "", role: "client", relationship: "client", reason: "" };

export default function InvitationPreparation({ currentEmail }: { currentEmail: string | null }) {
  const [draft, setDraft] = useState<InvitationDraft>(emptyDraft);
  const [review, setReview] = useState<InvitationDraft | null>(null);
  const [error, setError] = useState("");

  function change<K extends keyof InvitationDraft>(key: K, value: InvitationDraft[K]) {
    setDraft(current => ({ ...current, [key]: value }));
  }

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const result = reviewInvitationDraft(draft, currentEmail);
    if (!result.ok) { setError(result.error); setReview(null); return; }
    setError("");
    setDraft(result.draft);
    setReview(result.draft);
  }

  return <section aria-labelledby="invitation-preparation-heading" className="rounded-2xl border border-line bg-white p-5 sm:p-7">
    <h2 id="invitation-preparation-heading" className="font-serif text-2xl text-navy">Prepare an account invitation</h2>
    <p className="mt-3 text-sm leading-7 text-gray">Review the recipient and intended account context. Nothing is sent, no account is created and no access is granted.</p>
    {review ? <div className="mt-5 space-y-5">
      <p role="status" className="rounded-xl border border-amber-300 bg-amber-50 p-4 text-sm leading-6">Local preparation only. No invitation, user account, membership, employment relationship or permission grant was created.</p>
      <dl className="grid gap-4 rounded-xl border border-line p-5 text-sm sm:grid-cols-2"><div><dt className="text-gray">Recipient</dt><dd className="mt-1 break-all font-semibold text-navy">{review.email}</dd></div><div><dt className="text-gray">Intended application role</dt><dd className="mt-1 font-semibold text-navy">{review.role}</dd></div><div><dt className="text-gray">Working relationship</dt><dd className="mt-1 font-semibold text-navy">{review.relationship}</dd></div><div className="sm:col-span-2"><dt className="text-gray">Internal reason</dt><dd className="mt-1 whitespace-pre-wrap break-words text-navy">{review.reason}</dd></div></dl>
      <p className="text-xs leading-6 text-gray">The recipient must still authenticate and accept a valid token. Department, organization membership, project assignments and granular permissions require their separate verified workflows.</p>
      <div className="flex flex-wrap gap-3"><button type="button" onClick={() => setReview(null)} className="rounded-xl border border-line px-4 py-3 text-sm font-semibold">Edit invitation</button><button type="button" disabled className="rounded-xl bg-navy px-4 py-3 text-sm font-semibold text-white opacity-50">Send invitation unavailable</button></div>
    </div> : <form onSubmit={submit} className="mt-5 space-y-5">
      {error && <p role="alert" className="text-sm text-red-800">{error}</p>}
      <label className="block text-sm font-semibold text-navy">Recipient email<input type="email" required autoComplete="off" maxLength={254} value={draft.email} onChange={event => change("email", event.target.value)} className={field} aria-describedby="invitation-email-help"/><span id="invitation-email-help" className="mt-2 block text-xs leading-5 font-normal text-gray">A matching email alone does not assign client, organization or project access.</span></label>
      <div className="grid gap-5 sm:grid-cols-2"><label className="block text-sm font-semibold text-navy">Intended application role<select value={draft.role} onChange={event => change("role", event.target.value as InvitationDraft["role"])} className={field}><option value="client">client</option><option value="staff">staff</option><option value="admin">admin</option><option value="super_admin" disabled>super_admin · protected owner governance</option></select></label><label className="block text-sm font-semibold text-navy">Working relationship<select value={draft.relationship} onChange={event => change("relationship", event.target.value as InvitationDraft["relationship"])} className={field}>{invitationRelationships.map(value => <option key={value} value={value}>{value}</option>)}</select></label></div>
      <div className="rounded-xl bg-pale p-4 text-xs leading-6 text-gray"><p>Role and relationship are separate. Staff/admin invite preparation does not verify employment or contractor engagement. Client invitation does not add organization membership. The protected `super_admin` role is not available through this form.</p></div>
      <label className="block text-sm font-semibold text-navy">Invitation rationale<textarea required minLength={20} maxLength={1000} rows={4} value={draft.reason} onChange={event => change("reason", event.target.value)} className={field} aria-describedby="invitation-reason-help"/><span id="invitation-reason-help" className="mt-2 block text-xs leading-5 font-normal text-gray">20–1000 characters. This internal explanation stays in page memory.</span></label>
      <button type="submit" className="rounded-xl bg-navy px-4 py-3 text-sm font-semibold text-white">Review invitation</button>
    </form>}
  </section>;
}
