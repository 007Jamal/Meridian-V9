"use client";

import { useState, type FormEvent } from "react";

type Draft = { title: string; clientMessage: string; internalContext: string };
const empty: Draft = { title: "", clientMessage: "", internalContext: "" };
const field = "mt-2 block w-full rounded-xl border border-line bg-white px-4 py-3 text-sm text-navy outline-none focus:border-accent focus:ring-2 focus:ring-accent/20";

export default function ProjectUpdatePreparation() {
  const [draft, setDraft] = useState<Draft>(empty);
  const [reviewing, setReviewing] = useState(false);
  const [error, setError] = useState("");

  function review(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const client = draft.clientMessage.trim();
    const internal = draft.internalContext.trim();
    if (!client && !internal) {
      setError("Enter a client-facing update, internal context, or both.");
      setReviewing(false);
      return;
    }
    if ((client && client.length < 10) || (internal && internal.length < 10)) {
      setError("Each update section you use must contain at least 10 characters.");
      setReviewing(false);
      return;
    }
    setError("");
    setReviewing(true);
  }

  return <section className="mt-6 rounded-2xl border border-line bg-white p-5 sm:p-6" aria-labelledby="project-update-preparation-heading">
    <h3 id="project-update-preparation-heading" className="font-serif text-xl text-navy">Prepare a project update</h3>
    <p className="mt-2 text-sm leading-6 text-gray">Keep the client message and private delivery context in separate fields. Review here does not save, notify, or change project status.</p>
    {reviewing ? <>
      <p role="status" className="mt-4 rounded-xl border border-amber-300 bg-amber-50 p-4 text-sm leading-6">Local review only: nothing was saved or sent and the project status did not change.</p>
      <h4 className="mt-5 font-semibold">{draft.title.trim()}</h4>
      <div className="mt-4 grid gap-4 sm:grid-cols-2">
        <section className="rounded-xl border border-line p-4"><h4 className="text-sm font-semibold">Client-facing update</h4><p className="mt-2 whitespace-pre-wrap text-sm leading-6 text-gray">{draft.clientMessage.trim() || "No client message prepared."}</p></section>
        <section className="rounded-xl border border-line bg-slate-50 p-4"><h4 className="text-sm font-semibold">Private internal context</h4><p className="mt-2 whitespace-pre-wrap text-sm leading-6 text-gray">{draft.internalContext.trim() || "No internal context prepared."}</p></section>
      </div>
      <div className="mt-4 flex flex-wrap gap-3"><button type="button" onClick={() => setReviewing(false)} className="rounded-xl border border-line px-4 py-3 text-sm font-semibold">Edit update</button><button type="button" disabled className="rounded-xl bg-navy px-4 py-3 text-sm font-semibold text-white opacity-50">Save or send unavailable</button></div>
    </> : <form onSubmit={review} className="mt-4 space-y-4">
      {error && <p role="alert" className="text-sm text-red-700">{error}</p>}
      <div><label htmlFor="project-update-title" className="text-sm font-semibold">Update title</label><input id="project-update-title" required minLength={3} maxLength={120} value={draft.title} onChange={event => setDraft({ ...draft, title: event.target.value })} className={field}/></div>
      <div className="grid gap-4 lg:grid-cols-2">
        <div><label htmlFor="project-client-update" className="text-sm font-semibold">Client-facing update</label><textarea id="project-client-update" maxLength={3000} rows={5} value={draft.clientMessage} onChange={event => setDraft({ ...draft, clientMessage: event.target.value })} className={field} aria-describedby="project-client-update-help"/><p id="project-client-update-help" className="mt-2 text-xs leading-5 text-gray">Write only information the client is authorized to see. Add the next step here when one is confirmed.</p></div>
        <div><label htmlFor="project-internal-context" className="text-sm font-semibold">Private internal context</label><textarea id="project-internal-context" maxLength={3000} rows={5} value={draft.internalContext} onChange={event => setDraft({ ...draft, internalContext: event.target.value })} className={field} aria-describedby="project-internal-context-help"/><p id="project-internal-context-help" className="mt-2 text-xs leading-5 text-gray">Not client-visible. Keep access, HR, finance and sensitive incident details in their authorized workflows.</p></div>
      </div>
      <button type="submit" className="rounded-xl bg-navy px-4 py-3 text-sm font-semibold text-white">Review update</button>
    </form>}
  </section>;
}
