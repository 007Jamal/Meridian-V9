"use client";

import { useState, type FormEvent } from "react";
import { preparePortalMessage } from "@/lib/portal-communication-policy";

export default function MessageComposer() {
  const [body, setBody] = useState("");
  const [draft, setDraft] = useState<string | null>(null);
  const [error, setError] = useState("");

  function review(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const result = preparePortalMessage(body);
    if (!result.ok) { setError(result.error); setDraft(null); return; }
    setError("");
    setDraft(result.body);
  }

  if (draft !== null) return <section className="mt-6 rounded-2xl border border-line bg-[#fafbfd] p-4">
    <h2 className="font-serif text-xl text-navy">Review your message</h2>
    <p className="mt-3 whitespace-pre-wrap break-words rounded-xl bg-white p-4 text-sm leading-6 text-navy">{draft}</p>
    <p role="status" className="mt-3 rounded-xl bg-pale p-4 text-xs leading-6 text-navy">Preparation only. Your message was not sent or saved, and no notification was sent.</p>
    <div className="mt-4 flex flex-wrap gap-3"><button type="button" onClick={() => setDraft(null)} className="rounded-xl border border-line bg-white px-4 py-3 text-xs font-semibold text-navy">Edit message</button><button type="button" disabled className="rounded-xl bg-navy px-5 py-3 text-xs font-semibold text-white opacity-50">Send message unavailable</button></div>
  </section>;

  return <form onSubmit={review} className="mt-6 rounded-2xl border border-line bg-[#fafbfd] p-4">
    <label htmlFor="message-body" className="sr-only">Message Meridian</label>
    <textarea id="message-body" value={body} onChange={event => setBody(event.target.value)} maxLength={4000} rows={4} placeholder="Write a message to Meridian…" className="w-full resize-y rounded-xl border border-line bg-white px-4 py-3 text-sm leading-6 text-navy outline-none transition placeholder:text-gray focus:border-accent"/>
    <div className="mt-3 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between"><p className="text-xs leading-6 text-gray">Prepare a reply for this conversation. Sending and notification delivery are not connected.</p><button type="submit" disabled={!body.trim()} className="inline-flex min-h-10 items-center justify-center rounded-xl bg-navy px-5 text-xs font-semibold text-white transition hover:bg-accent disabled:cursor-not-allowed disabled:opacity-50">Review message</button></div>
    {error ? <p role="alert" className="mt-3 text-xs leading-6 text-red-700">{error}</p> : null}
  </form>;
}
