"use client";

import { useState, type FormEvent } from "react";
import { prepareSupportFollowUp } from "@/lib/portal-workspace-policy";

export default function SupportFollowUpPreparation({ allowed }: { allowed: boolean }) {
  const [message, setMessage] = useState("");
  const [review, setReview] = useState<string | null>(null);
  const [error, setError] = useState("");
  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const result = prepareSupportFollowUp({ message });
    if (!result.ok) { setError(result.error); return; }
    setReview(result.draft.message);
    setError("");
  }

  if (!allowed) return <section className="rounded-2xl border border-line bg-white p-6" aria-labelledby="support-follow-up-heading">
    <h2 id="support-follow-up-heading" className="font-serif text-2xl text-navy">Follow up on this request</h2>
    <p className="mt-3 text-sm leading-7 text-gray">This case is not open for a follow-up. Prepare a new support request if you need more help.</p>
  </section>;

  if (review !== null) return <section className="rounded-2xl border border-line bg-white p-6" aria-labelledby="support-follow-up-review-heading">
    <h2 id="support-follow-up-review-heading" className="font-serif text-2xl text-navy">Review your follow-up</h2>
    <p role="status" className="mt-4 rounded-xl border border-amber-300 bg-amber-50 p-4 text-sm leading-6">This reply is only prepared in this page. It was not sent or saved, and no notification was created.</p>
    <p className="mt-4 whitespace-pre-wrap break-words text-sm leading-7 text-navy">{review}</p>
    <div className="mt-5 flex flex-wrap gap-3"><button type="button" onClick={() => setReview(null)} className="rounded-xl border border-line px-4 py-3 text-sm font-semibold">Edit follow-up</button><button type="button" disabled className="rounded-xl bg-navy px-4 py-3 text-sm font-semibold text-white opacity-50">Send follow-up unavailable</button></div>
  </section>;

  return <section className="rounded-2xl border border-line bg-white p-6" aria-labelledby="support-follow-up-heading">
    <h2 id="support-follow-up-heading" className="font-serif text-2xl text-navy">Follow up on this request</h2>
    <p className="mt-3 text-sm leading-7 text-gray">Prepare a message about this case. Sending and case conversation history are not connected yet.</p>
    <form className="mt-5 space-y-4" onSubmit={submit}>
      <label htmlFor="support-follow-up-message" className="block text-sm font-semibold text-navy">Your follow-up<textarea id="support-follow-up-message" required minLength={10} maxLength={2000} rows={5} value={message} onChange={event => setMessage(event.target.value)} className="mt-2 block w-full rounded-xl border border-line bg-white px-4 py-3 text-sm outline-none focus:border-accent focus:ring-2 focus:ring-accent/20" aria-describedby="support-follow-up-help"/></label>
      <p id="support-follow-up-help" className="text-xs leading-5 text-gray">Use 10–2,000 characters. Do not include passwords or payment card details.</p>
      {error && <p role="alert" className="text-sm text-red-800">{error}</p>}
      <button type="submit" className="rounded-xl bg-navy px-4 py-3 text-sm font-semibold text-white">Review follow-up</button>
    </form>
  </section>;
}
