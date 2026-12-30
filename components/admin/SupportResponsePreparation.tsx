"use client";

import { useState, type FormEvent } from "react";
import { supportResponsePreparationAllowed } from "@/lib/admin-operations-policy";

const field = "mt-2 block w-full rounded-xl border border-line bg-white px-4 py-3 text-sm text-navy outline-none focus:border-accent focus:ring-2 focus:ring-accent/20";

export default function SupportResponsePreparation({ currentStatus }: { currentStatus: string }) {
  const [reply, setReply] = useState("");
  const [nextAction, setNextAction] = useState("");
  const [internalNote, setInternalNote] = useState("");
  const [reviewing, setReviewing] = useState(false);
  const [error, setError] = useState("");

  function prepare(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const clientReply = reply.trim();
    const action = nextAction.trim();
    if (!clientReply || !action) {
      setError("Write a client-facing update and an internal next action before reviewing the draft.");
      return;
    }
    if (clientReply.length > 2000 || action.length > 1000 || internalNote.length > 4000) {
      setError("The client update is limited to 2,000 characters, the next action to 1,000, and internal notes to 4,000.");
      return;
    }
    setError("");
    setReviewing(true);
  }

  if (reviewing) return <section className="rounded-2xl border border-line bg-white p-5 sm:p-7" aria-labelledby="support-draft-heading">
    <h2 id="support-draft-heading" className="font-serif text-2xl">Review response preparation</h2>
    <p role="status" className="mt-4 rounded-xl border border-amber-300 bg-amber-50 p-4 text-sm leading-6">This is an unsaved preparation. No reply was sent, no case status changed, and no internal note was stored.</p>
    <dl className="mt-5 space-y-5 text-sm">
      <div><dt className="font-semibold">Current recorded status</dt><dd className="mt-1 text-gray">{currentStatus}</dd></div>
      <div><dt className="font-semibold">Client-facing update</dt><dd className="mt-2 whitespace-pre-wrap break-words leading-7">{reply.trim()}</dd></div>
      <div><dt className="font-semibold">Internal next action</dt><dd className="mt-2 whitespace-pre-wrap break-words leading-7">{nextAction.trim()}</dd><p className="mt-2 text-xs leading-5 text-gray">This proposed action is internal preparation only and has no assigned owner or due date.</p></div>
      <div><dt className="font-semibold">Internal follow-up note</dt><dd className="mt-2 whitespace-pre-wrap break-words leading-7">{internalNote.trim() || "No internal note prepared."}</dd><p className="mt-2 text-xs leading-5 text-gray">This note is for internal planning and must never be included in a client response.</p></div>
    </dl>
    <div className="mt-6 flex flex-wrap gap-3"><button type="button" onClick={() => setReviewing(false)} className="rounded-xl border border-line px-4 py-3 text-sm font-semibold">Edit preparation</button><button type="button" disabled className="rounded-xl bg-navy px-4 py-3 text-sm font-semibold text-white opacity-50">Save and send unavailable</button></div>
  </section>;

  if (!supportResponsePreparationAllowed(currentStatus)) return <section className="rounded-2xl border border-line bg-pale p-5"><h2 className="font-serif text-2xl">Response preparation unavailable</h2><p className="mt-3 text-sm leading-7 text-gray">The recorded case status does not allow a new response preparation. Reopen or transition the case through the authorized workflow before preparing another update.</p></section>;

  return <section className="rounded-2xl border border-line bg-white p-5 sm:p-7" aria-labelledby="support-response-heading">
    <h2 id="support-response-heading" className="font-serif text-2xl">Prepare a response</h2>
    <p className="mt-3 text-sm leading-7 text-gray">Prepare a client update separately from internal follow-up. This page does not save or send either field, and the current case status stays unchanged.</p>
    <form className="mt-5 space-y-5" onSubmit={prepare}>
      {error && <p role="alert" className="text-sm text-red-700">{error}</p>}
      <div><label htmlFor="support-client-update" className="text-sm font-semibold">Client-facing update <span aria-hidden="true">*</span></label><textarea id="support-client-update" required maxLength={2000} rows={5} value={reply} onChange={event => setReply(event.target.value)} className={field} aria-describedby="support-client-update-help"/><p id="support-client-update-help" className="mt-2 text-xs text-gray">Up to 2,000 characters. This text is intended for the client if separately approved and sent.</p></div>
      <div><label htmlFor="support-next-action" className="text-sm font-semibold">Internal next action <span aria-hidden="true">*</span></label><textarea id="support-next-action" required maxLength={1000} rows={3} value={nextAction} onChange={event => setNextAction(event.target.value)} className={field} aria-describedby="support-next-action-help"/><p id="support-next-action-help" className="mt-2 text-xs text-gray">Up to 1,000 characters. Owner and due date are not recorded in this preparation.</p></div>
      <div><label htmlFor="support-internal-note" className="text-sm font-semibold">Internal follow-up note</label><textarea id="support-internal-note" maxLength={4000} rows={4} value={internalNote} onChange={event => setInternalNote(event.target.value)} className={field} aria-describedby="support-internal-note-help"/><p id="support-internal-note-help" className="mt-2 text-xs text-gray">Up to 4,000 characters. Kept separate from client-facing text.</p></div>
      <button type="submit" className="rounded-xl bg-navy px-4 py-3 text-sm font-semibold text-white">Review preparation</button>
    </form>
  </section>;
}
