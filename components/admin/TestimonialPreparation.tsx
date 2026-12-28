"use client";

import { useState, type FormEvent } from "react";
import { prepareTestimonialDraft, type TestimonialDraft } from "@/lib/testimonial-draft-policy";

const field = "mt-2 block w-full rounded-xl border border-line bg-white px-4 py-3 text-sm text-navy outline-none focus:border-accent focus:ring-2 focus:ring-accent/20";

export default function TestimonialPreparation() {
  const [attribution, setAttribution] = useState("");
  const [relationship, setRelationship] = useState("");
  const [quote, setQuote] = useState("");
  const [draft, setDraft] = useState<TestimonialDraft | null>(null);
  const [error, setError] = useState("");

  function review(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const result = prepareTestimonialDraft({ attribution, relationship, quote });
    if (!result.ok) { setError(result.error); return; }
    setDraft(result.draft);
    setAttribution(result.draft.attribution); setRelationship(result.draft.relationship); setQuote(result.draft.quote); setError("");
  }

  return <section className="max-w-4xl rounded-2xl border border-line bg-white p-5 sm:p-7" aria-labelledby="testimonial-preparation-heading">
    <h2 id="testimonial-preparation-heading" className="font-serif text-2xl">{draft ? "Review testimonial preparation" : "Prepare a testimonial"}</h2>
    <p className="mt-3 text-sm leading-7 text-gray">Use only text that is approved for public review. Do not enter contact details, private project information or sensitive personal details.</p>
    {draft ? <>
      <p role="status" className="mt-5 rounded-xl border border-amber-300 bg-amber-50 p-4 text-sm leading-6">Consent is unverified. No testimonial was saved or published, and this preparation is not consent evidence.</p>
      <article className="mt-5 rounded-2xl border border-line bg-pale p-6"><p className="text-xs font-semibold uppercase tracking-[0.14em] text-accent">{draft.relationship}</p><blockquote className="mt-4 font-serif text-xl leading-8 text-navy">“{draft.quote}”</blockquote><p className="mt-5 text-sm font-semibold text-navy">{draft.attribution || "Anonymous attribution"}</p></article>
      <div className="mt-6 flex flex-wrap gap-3"><button type="button" onClick={() => setDraft(null)} className="rounded-xl border border-line px-4 py-3 text-sm font-semibold">Edit preparation</button><button type="button" disabled className="rounded-xl bg-navy px-4 py-3 text-sm font-semibold text-white opacity-50">Save unavailable</button><button type="button" disabled className="rounded-xl border border-line px-4 py-3 text-sm font-semibold text-gray opacity-60">Publish unavailable</button></div>
      <p className="mt-3 text-xs leading-5 text-gray">Publication needs durable, version-specific consent and an authorized review. Keep testimonial approval separate from project delivery and account access.</p>
    </> : <form onSubmit={review} className="mt-5 space-y-5">
      {error && <p role="alert" className="text-sm text-red-700">{error}</p>}
      <label className="block text-sm font-semibold">Public attribution (optional)<input maxLength={100} value={attribution} onChange={event => setAttribution(event.target.value)} className={field}/><span className="mt-1 block text-xs font-normal text-gray">May be left blank for an anonymous preview. Do not include email or phone details.</span></label>
      <label className="block text-sm font-semibold">Service or relationship context<input required minLength={2} maxLength={100} value={relationship} onChange={event => setRelationship(event.target.value)} className={field}/></label>
      <label className="block text-sm font-semibold">Testimonial text<textarea required minLength={30} maxLength={1200} rows={6} value={quote} onChange={event => setQuote(event.target.value)} className={field}/><span className="mt-1 block text-xs font-normal text-gray">30–1,200 characters. Remove private project details and personal contact information.</span></label>
      <button type="submit" className="rounded-xl bg-navy px-4 py-3 text-sm font-semibold text-white">Review testimonial</button>
    </form>}
  </section>;
}
