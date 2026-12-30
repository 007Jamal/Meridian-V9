"use client";

import { useState, type FormEvent } from "react";
import { preparePortfolioDraft, type PortfolioDraft } from "@/lib/portfolio-draft-policy";

const field = "mt-2 block w-full rounded-xl border border-line bg-white px-4 py-3 text-sm text-navy outline-none focus:border-accent focus:ring-2 focus:ring-accent/20";

export default function PortfolioPreparation() {
  const [values, setValues] = useState({ title: "", slug: "", summary: "", description: "", projectType: "concept" as "concept" | "client_work", clientName: "", industry: "", seoTitle: "", seoDescription: "" });
  const [draft, setDraft] = useState<PortfolioDraft | null>(null);
  const [error, setError] = useState("");

  function review(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const result = preparePortfolioDraft(values);
    if (!result.ok) { setError(result.error); return; }
    setDraft(result.draft);
    setValues({ title: result.draft.title, slug: result.draft.slug, summary: result.draft.summary, description: result.draft.description, projectType: result.draft.projectType, clientName: result.draft.clientName, industry: result.draft.industry, seoTitle: result.draft.seoTitle, seoDescription: result.draft.seoDescription });
    setError("");
  }

  return <section className="max-w-5xl rounded-2xl border border-line bg-white p-5 sm:p-7" aria-labelledby="portfolio-preparation-heading">
    <h2 id="portfolio-preparation-heading" className="font-serif text-2xl">{draft ? "Review portfolio draft" : "Prepare a portfolio entry"}</h2>
    <p className="mt-3 text-sm leading-7 text-gray">Separate concept work from delivered client work. Do not include confidential project details, unsupported outcomes or metrics without evidence and approval.</p>
    {draft ? <>
      <p role="status" className="mt-5 rounded-xl border border-amber-300 bg-amber-50 p-4 text-sm leading-6">Consent and source verification are unverified. Nothing was saved, published, or added to the public portfolio.</p>
      <div className="mt-5 grid gap-5 lg:grid-cols-[1.2fr_0.8fr]">
        <article className="rounded-2xl border border-line p-5"><span className="inline-flex rounded-full border border-line bg-white px-3 py-1 text-xs font-semibold text-accent">{draft.projectType === "concept" ? "Concept project" : "Delivered client work · approval required"}</span><h3 className="mt-4 font-serif text-3xl text-navy">{draft.title}</h3>{draft.industry && <p className="mt-2 text-xs font-semibold uppercase tracking-[0.14em] text-gray">{draft.industry}</p>}<p className="mt-4 text-base leading-7 text-navy">{draft.summary}</p><p className="mt-4 whitespace-pre-wrap break-words text-sm leading-7 text-gray">{draft.description}</p>{draft.clientName && draft.projectType === "client_work" && <p className="mt-5 text-sm text-gray">Client: {draft.clientName}</p>}</article>
        <aside className="h-fit rounded-2xl border border-line bg-pale p-5"><p className="text-xs font-semibold uppercase tracking-[0.14em] text-accent">Search and route preview</p><p className="mt-3 break-all text-xs text-gray">www.meridiansolutions.agency{draft.canonicalPath}</p><h3 className="mt-2 text-lg font-medium text-[#1a0dab]">{draft.seoTitle || `${draft.title} | Meridian Solutions`}</h3><p className="mt-1 text-sm leading-6 text-gray">{draft.seoDescription || draft.summary}</p><p className="mt-4 text-xs text-gray">Canonical path: {draft.canonicalPath}</p></aside>
      </div>
      <div className="mt-6 flex flex-wrap gap-3"><button type="button" onClick={() => setDraft(null)} className="rounded-xl border border-line px-4 py-3 text-sm font-semibold">Edit preparation</button><button type="button" disabled className="rounded-xl bg-navy px-4 py-3 text-sm font-semibold text-white opacity-50">Save unavailable</button><button type="button" disabled className="rounded-xl border border-line px-4 py-3 text-sm font-semibold text-gray opacity-60">Publish unavailable</button></div>
      <p className="mt-3 text-xs leading-5 text-gray">Slug uniqueness, client consent, source evidence, status, revisions, media, publication approval, redirects and cache invalidation require the connected portfolio workflow.</p>
    </> : <form onSubmit={review} className="mt-5 space-y-5">
      {error && <p role="alert" className="text-sm text-red-700">{error}</p>}
      <label className="block text-sm font-semibold">Project title<input required minLength={8} maxLength={140} value={values.title} onChange={e=>setValues({...values,title:e.target.value})} className={field}/></label>
      <label className="block text-sm font-semibold">URL slug<input required maxLength={120} pattern="[a-z0-9]+(-[a-z0-9]+)*" value={values.slug} onChange={e=>setValues({...values,slug:e.target.value.toLowerCase()})} className={field}/><span className="mt-1 block text-xs font-normal text-gray">Changing an existing published path later requires an approved redirect.</span></label>
      <div className="grid gap-5 sm:grid-cols-2"><label className="text-sm font-semibold">Project classification<select value={values.projectType} onChange={e=>setValues({...values,projectType:e.target.value as "concept"|"client_work",clientName:e.target.value==="concept"?"":values.clientName})} className={field}><option value="concept">Concept project</option><option value="client_work">Delivered client work</option></select></label><label className="text-sm font-semibold">Industry<input maxLength={100} value={values.industry} onChange={e=>setValues({...values,industry:e.target.value})} className={field}/></label></div>
      {values.projectType === "client_work" && <label className="block text-sm font-semibold">Public client name (only with explicit approval)<input maxLength={120} value={values.clientName} onChange={e=>setValues({...values,clientName:e.target.value})} className={field}/></label>}
      <label className="block text-sm font-semibold">Portfolio summary<textarea required minLength={30} maxLength={300} rows={3} value={values.summary} onChange={e=>setValues({...values,summary:e.target.value})} className={field}/></label>
      <label className="block text-sm font-semibold">Case study description<textarea required minLength={60} maxLength={4000} rows={8} value={values.description} onChange={e=>setValues({...values,description:e.target.value})} className={field}/></label>
      <div className="rounded-xl border border-line p-5"><h3 className="text-sm font-semibold text-navy">Search metadata (optional)</h3><div className="mt-4 space-y-4"><label className="block text-sm font-semibold">SEO title<input maxLength={140} value={values.seoTitle} onChange={e=>setValues({...values,seoTitle:e.target.value})} className={field}/></label><label className="block text-sm font-semibold">SEO description<textarea maxLength={320} rows={3} value={values.seoDescription} onChange={e=>setValues({...values,seoDescription:e.target.value})} className={field}/></label></div></div>
      <button type="submit" className="rounded-xl bg-navy px-4 py-3 text-sm font-semibold text-white">Review portfolio draft</button>
    </form>}
  </section>;
}
