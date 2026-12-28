"use client";

import { useState, type FormEvent } from "react";

const field = "mt-2 block w-full rounded-xl border border-line bg-white px-4 py-3 text-sm text-navy outline-none focus:border-accent focus:ring-2 focus:ring-accent/20";

export default function FaqPreparation() {
  const [question, setQuestion] = useState("");
  const [answer, setAnswer] = useState("");
  const [category, setCategory] = useState("");
  const [displayOrder, setDisplayOrder] = useState("0");
  const [featured, setFeatured] = useState(false);
  const [reviewing, setReviewing] = useState(false);
  const [error, setError] = useState("");

  function preview(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const cleanQuestion = question.trim(), cleanAnswer = answer.trim(), cleanCategory = category.trim(), order = Number(displayOrder);
    if (cleanQuestion.length < 6 || cleanQuestion.length > 240) return setError("Use 6–240 characters for the question.");
    if (cleanAnswer.length < 10 || cleanAnswer.length > 5000) return setError("Use 10–5,000 characters for the answer.");
    if (cleanCategory.length > 80) return setError("Use at most 80 characters for the category.");
    if (!Number.isInteger(order) || order < 0 || order > 9999) return setError("Display order must be a whole number from 0 to 9,999.");
    setQuestion(cleanQuestion); setAnswer(cleanAnswer); setCategory(cleanCategory); setError(""); setReviewing(true);
  }

  return <section className="max-w-3xl rounded-2xl border border-line bg-white p-5 sm:p-7" aria-labelledby="faq-preparation-heading">
    <h2 id="faq-preparation-heading" className="font-serif text-2xl">{reviewing ? "Review FAQ draft" : "Prepare an FAQ draft"}</h2>
    <p className="mt-3 text-sm leading-7 text-gray">This is a local draft preparation. It is not saved, published or shown on the public website.</p>
    {reviewing ? <>
      <p role="status" className="mt-4 rounded-xl border border-amber-300 bg-amber-50 p-4 text-sm leading-6">No FAQ record was created or changed. Publication status remains untouched.</p>
      <article className="mt-5 rounded-xl border border-line p-5"><p className="text-xs font-semibold uppercase tracking-wide text-accent">{category || "Uncategorized"} · Draft · Order {displayOrder} · {featured ? "Featured" : "Not featured"}</p><h3 className="mt-3 font-serif text-2xl text-navy">{question}</h3><p className="mt-4 whitespace-pre-wrap break-words text-sm leading-7 text-gray">{answer}</p></article>
      <div className="mt-6 flex flex-wrap gap-3"><button type="button" onClick={() => setReviewing(false)} className="rounded-xl border border-line px-4 py-3 text-sm font-semibold">Edit draft</button><button type="button" disabled className="rounded-xl bg-navy px-4 py-3 text-sm font-semibold text-white opacity-50">Save draft unavailable</button><button type="button" disabled className="rounded-xl border border-line px-4 py-3 text-sm font-semibold text-gray opacity-60">Publish unavailable</button></div>
    </> : <form onSubmit={preview} className="mt-5 space-y-5">
      {error && <p role="alert" className="text-sm text-red-700">{error}</p>}
      <div><label htmlFor="faq-question" className="text-sm font-semibold">Question</label><input id="faq-question" required maxLength={240} value={question} onChange={event => setQuestion(event.target.value)} className={field}/><p className="mt-2 text-xs text-gray">6–240 characters.</p></div>
      <div><label htmlFor="faq-answer" className="text-sm font-semibold">Answer</label><textarea id="faq-answer" required maxLength={5000} rows={7} value={answer} onChange={event => setAnswer(event.target.value)} className={field}/><p className="mt-2 text-xs text-gray">10–5,000 characters.</p></div>
      <div className="grid gap-5 sm:grid-cols-2"><div><label htmlFor="faq-category" className="text-sm font-semibold">Category (optional)</label><input id="faq-category" maxLength={80} value={category} onChange={event => setCategory(event.target.value)} className={field}/></div><div><label htmlFor="faq-order" className="text-sm font-semibold">Display order</label><input id="faq-order" type="number" min={0} max={9999} step={1} required value={displayOrder} onChange={event => setDisplayOrder(event.target.value)} className={field}/></div></div>
      <label className="flex items-start gap-3 text-sm"><input type="checkbox" checked={featured} onChange={event => setFeatured(event.target.checked)} className="mt-1 size-4 accent-navy"/><span>Prepare this item as featured. This does not change public placement.</span></label>
      <button type="submit" className="rounded-xl bg-navy px-4 py-3 text-sm font-semibold text-white">Review FAQ draft</button>
    </form>}
  </section>;
}
