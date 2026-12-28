"use client";

import { useState, type FormEvent } from "react";
import { prepareGrantRevocation } from "@/lib/permission-grant-revocation-preparation";

export default function GrantRevocationPreparation({ eligible, permissionKey, userId, scope }: { eligible: boolean; permissionKey: string; userId: string; scope: string }) {
  const [reason, setReason] = useState("");
  const [review, setReview] = useState<string | null>(null);
  const [error, setError] = useState("");

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const result = prepareGrantRevocation(reason, eligible);
    if (!result.ok) { setError(result.error); return; }
    setReview(result.draft.reason);
    setError("");
  }

  return <section aria-labelledby="grant-revocation-heading" className="rounded-2xl border border-line bg-white p-5 sm:p-7">
    <h2 id="grant-revocation-heading" className="font-serif text-2xl text-navy">Revocation review preparation</h2>
    {!eligible ? <p role="status" className="mt-4 text-sm leading-7 text-gray">This grant is recorded as revoked or expired, so a new revocation preparation is unavailable.</p> : review !== null ? <>
      <p role="status" className="mt-4 rounded-xl border border-amber-300 bg-amber-50 p-4 text-sm leading-6">This review is held in this page only. The grant was not revoked, access did not change and no audit event was recorded.</p>
      <dl className="mt-5 space-y-4 text-sm"><div><dt className="text-xs font-semibold text-gray">Permission</dt><dd className="mt-1 font-semibold text-navy">{permissionKey}</dd></div><div><dt className="text-xs font-semibold text-gray">User record</dt><dd className="mt-1 break-all font-semibold text-navy">{userId}</dd></div><div><dt className="text-xs font-semibold text-gray">Scope</dt><dd className="mt-1 font-semibold text-navy">{scope}</dd></div><div><dt className="text-xs font-semibold text-gray">Proposed reason</dt><dd className="mt-1 whitespace-pre-wrap break-words leading-7 text-navy">{review}</dd></div></dl>
      <div className="mt-5 flex flex-wrap gap-3"><button type="button" onClick={() => setReview(null)} className="rounded-xl border border-line px-4 py-3 text-sm font-semibold">Edit revocation review</button><button type="button" disabled className="rounded-xl bg-navy px-4 py-3 text-sm font-semibold text-white opacity-50">Record revocation unavailable</button></div>
    </> : <form onSubmit={submit} className="mt-4 space-y-4">
      <p className="text-sm leading-7 text-gray">Prepare a reason for a separate authorized revocation workflow. A recorded grant does not prove effective access; this preparation cannot change it.</p>
      {error && <p role="alert" className="text-sm text-red-800">{error}</p>}
      <label htmlFor="grant-revocation-reason" className="block text-sm font-semibold text-navy">Reason for proposed revocation<textarea id="grant-revocation-reason" required minLength={20} maxLength={1000} rows={4} value={reason} onChange={event => setReason(event.target.value)} className="mt-2 block w-full rounded-xl border border-line bg-white px-4 py-3 text-sm outline-none focus:border-accent focus:ring-2 focus:ring-accent/20" aria-describedby="grant-revocation-help"/></label>
      <p id="grant-revocation-help" className="text-xs leading-5 text-gray">Use 20–1,000 characters. Do not include passwords or unrelated personal details.</p>
      <button type="submit" className="rounded-xl bg-navy px-4 py-3 text-sm font-semibold text-white">Review revocation</button>
    </form>}
  </section>;
}
