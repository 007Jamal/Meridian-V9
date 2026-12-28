"use client";

import { useState, type FormEvent } from "react";
import { prepareServiceDraft, type ServiceDraft } from "@/lib/service-draft-policy";

const field = "mt-2 block w-full rounded-xl border border-line bg-white px-4 py-3 text-sm text-navy outline-none focus:border-accent focus:ring-2 focus:ring-accent/20";

export default function ServicePreparation() {
  const [draft, setDraft] = useState<ServiceDraft | null>(null);
  const [error, setError] = useState("");
  const [values, setValues] = useState({ name: "", slug: "", contactValue: "", summary: "", description: "", order: "0", active: true, comingSoon: false });

  function review(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const result = prepareServiceDraft(values);
    if (!result.ok) { setError(result.error); return; }
    setDraft(result.draft);
    setError("");
  }

  return <section className="max-w-4xl rounded-2xl border border-line bg-white p-5 sm:p-7" aria-labelledby="service-preparation-heading">
    <h2 id="service-preparation-heading" className="font-serif text-2xl">{draft ? "Review service draft" : "Prepare a service draft"}</h2>
    <p className="mt-3 text-sm leading-7 text-gray">Prepare the public service copy and enquiry label together. This local review does not change published content or the live enquiry form.</p>
    {draft ? <>
      <p role="status" className="mt-5 rounded-xl border border-amber-300 bg-amber-50 p-4 text-sm leading-6">No service record was created or changed. Nothing was published, and the public site still uses its current content source.</p>
      <article className="mt-5 overflow-hidden rounded-2xl border border-line">
        <div className="border-b border-line bg-pale p-5"><p className="text-xs font-semibold uppercase tracking-[0.14em] text-accent">{draft.comingSoon ? "Coming soon" : draft.active ? "Active" : "Inactive"} · Order {draft.order}</p><h3 className="mt-2 font-serif text-3xl text-navy">{draft.name}</h3><p className="mt-2 text-sm text-gray">/{draft.slug} · Enquiry label: {draft.contactValue}</p></div>
        <div className="space-y-4 p-5"><p className="text-base leading-7 text-navy">{draft.summary}</p><p className="whitespace-pre-wrap break-words text-sm leading-7 text-gray">{draft.description}</p></div>
      </article>
      <div className="mt-6 flex flex-wrap gap-3"><button type="button" onClick={() => setDraft(null)} className="rounded-xl border border-line px-4 py-3 text-sm font-semibold">Edit draft</button><button type="button" disabled className="rounded-xl bg-navy px-4 py-3 text-sm font-semibold text-white opacity-50">Save draft unavailable</button><button type="button" disabled className="rounded-xl border border-line px-4 py-3 text-sm font-semibold text-gray opacity-60">Publish unavailable</button></div>
      <p className="mt-3 text-xs leading-5 text-gray">Before a connected editor is enabled, the service-table fields, public rendering source, enquiry labels, version history, approval and cache invalidation must be reconciled.</p>
    </> : <form onSubmit={review} className="mt-5 space-y-5">
      {error && <p role="alert" className="text-sm text-red-700">{error}</p>}
      <div className="grid gap-5 sm:grid-cols-2"><label className="text-sm font-semibold">Service name<input required minLength={3} maxLength={100} value={values.name} onChange={e => setValues({ ...values, name: e.target.value })} className={field}/></label><label className="text-sm font-semibold">URL slug<input required maxLength={100} pattern="[a-z0-9]+(-[a-z0-9]+)*" value={values.slug} onChange={e => setValues({ ...values, slug: e.target.value.toLowerCase() })} className={field}/><span className="mt-1 block text-xs font-normal text-gray">Lowercase words separated by single hyphens.</span></label></div>
      <label className="block text-sm font-semibold">Enquiry service label<input required minLength={2} maxLength={80} value={values.contactValue} onChange={e => setValues({ ...values, contactValue: e.target.value })} className={field}/><span className="mt-1 block text-xs font-normal text-gray">This must later match an accepted contact-form choice.</span></label>
      <label className="block text-sm font-semibold">Public summary<textarea required minLength={20} maxLength={300} rows={3} value={values.summary} onChange={e => setValues({ ...values, summary: e.target.value })} className={field}/><span className="mt-1 block text-xs font-normal text-gray">20–300 characters.</span></label>
      <label className="block text-sm font-semibold">Public description<textarea required minLength={40} maxLength={3000} rows={7} value={values.description} onChange={e => setValues({ ...values, description: e.target.value })} className={field}/><span className="mt-1 block text-xs font-normal text-gray">40–3,000 characters. Avoid unsupported claims, guarantees or invented metrics.</span></label>
      <div className="grid gap-5 sm:grid-cols-3"><label className="text-sm font-semibold">Display order<input type="number" min={0} max={9999} step={1} required value={values.order} onChange={e => setValues({ ...values, order: e.target.value })} className={field}/></label><label className="flex items-center gap-3 pt-2 text-sm"><input type="checkbox" checked={values.active} onChange={e => setValues({ ...values, active: e.target.checked })} className="size-4 accent-navy"/>Active when published</label><label className="flex items-center gap-3 pt-2 text-sm"><input type="checkbox" checked={values.comingSoon} onChange={e => setValues({ ...values, comingSoon: e.target.checked })} className="size-4 accent-navy"/>Coming soon</label></div>
      <button type="submit" className="rounded-xl bg-navy px-4 py-3 text-sm font-semibold text-white">Review service draft</button>
    </form>}
  </section>;
}
