"use client";

import { useState, type FormEvent } from "react";
import { prepareTeamProfileDraft, type TeamProfileDraft } from "@/lib/team-profile-draft-policy";

const field = "mt-2 block w-full rounded-xl border border-line bg-white px-4 py-3 text-sm text-navy outline-none focus:border-accent focus:ring-2 focus:ring-accent/20";

export default function TeamProfilePreparation() {
  const [name, setName] = useState("");
  const [title, setTitle] = useState("");
  const [order, setOrder] = useState("0");
  const [draft, setDraft] = useState<TeamProfileDraft | null>(null);
  const [error, setError] = useState("");

  function review(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const result = prepareTeamProfileDraft({ name, title, order });
    if (!result.ok) { setError(result.error); return; }
    setDraft(result.draft);
    setName(result.draft.name); setTitle(result.draft.title); setOrder(String(result.draft.order)); setError("");
  }

  return <section className="max-w-3xl rounded-2xl border border-line bg-white p-5 sm:p-7" aria-labelledby="team-profile-heading">
    <h2 id="team-profile-heading" className="font-serif text-2xl">{draft ? "Review public profile draft" : "Prepare a public profile"}</h2>
    <p className="mt-3 text-sm leading-7 text-gray">Only public display name, professional title and order belong here. Do not enter HR notes, employment terms, personal contact details or private assignment information.</p>
    {draft ? <>
      <p role="status" className="mt-5 rounded-xl border border-amber-300 bg-amber-50 p-4 text-sm leading-6">No profile was saved or published. This review does not verify a person's consent, employment status or authority to appear publicly.</p>
      <article className="mt-5 rounded-2xl border border-line bg-pale p-6 text-center"><p className="text-xs font-semibold uppercase tracking-[0.14em] text-accent">Planned public order {draft.order}</p><div aria-hidden="true" className="mx-auto mt-4 flex size-16 items-center justify-center rounded-full bg-white text-lg font-semibold text-navy">{draft.name.split(/\s+/).slice(0, 2).map(part => part[0]).join("").toUpperCase()}</div><h3 className="mt-3 text-lg font-semibold text-navy">{draft.name}</h3><p className="mt-1 text-sm text-gray">{draft.title}</p></article>
      <div className="mt-6 flex flex-wrap gap-3"><button type="button" onClick={() => setDraft(null)} className="rounded-xl border border-line px-4 py-3 text-sm font-semibold">Edit preparation</button><button type="button" disabled className="rounded-xl bg-navy px-4 py-3 text-sm font-semibold text-white opacity-50">Save profile unavailable</button><button type="button" disabled className="rounded-xl border border-line px-4 py-3 text-sm font-semibold text-gray opacity-60">Publish unavailable</button></div>
      <p className="mt-3 text-xs leading-5 text-gray">A later connected workflow must verify explicit public-profile approval, reconcile the public team source and keep HR records separate before publishing.</p>
    </> : <form onSubmit={review} className="mt-5 space-y-5">
      {error && <p role="alert" className="text-sm text-red-700">{error}</p>}
      <label className="block text-sm font-semibold">Public display name<input required minLength={2} maxLength={100} value={name} onChange={event => setName(event.target.value)} className={field}/></label>
      <label className="block text-sm font-semibold">Professional title<input required minLength={2} maxLength={120} value={title} onChange={event => setTitle(event.target.value)} className={field}/></label>
      <label className="block max-w-xs text-sm font-semibold">Display order<input required type="number" min={0} max={9999} step={1} value={order} onChange={event => setOrder(event.target.value)} className={field}/></label>
      <button type="submit" className="rounded-xl bg-navy px-4 py-3 text-sm font-semibold text-white">Review profile draft</button>
    </form>}
  </section>;
}
