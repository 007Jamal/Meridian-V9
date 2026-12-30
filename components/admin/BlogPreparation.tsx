"use client";

import { useState, type FormEvent } from "react";
import { prepareBlogDraft, type BlogDraft } from "@/lib/blog-draft-policy";

const field = "mt-2 block w-full rounded-xl border border-line bg-white px-4 py-3 text-sm text-navy outline-none focus:border-accent focus:ring-2 focus:ring-accent/20";

export default function BlogPreparation() {
  const [title, setTitle] = useState("");
  const [slug, setSlug] = useState("");
  const [excerpt, setExcerpt] = useState("");
  const [content, setContent] = useState("");
  const [draft, setDraft] = useState<BlogDraft | null>(null);
  const [error, setError] = useState("");

  function review(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const result = prepareBlogDraft({ title, slug, excerpt, content });
    if (!result.ok) { setError(result.error); return; }
    setDraft(result.draft);
    setTitle(result.draft.title); setSlug(result.draft.slug); setExcerpt(result.draft.excerpt); setContent(result.draft.content); setError("");
  }

  return <section className="max-w-4xl rounded-2xl border border-line bg-white p-5 sm:p-7" aria-labelledby="blog-preparation-heading">
    <h2 id="blog-preparation-heading" className="font-serif text-2xl">{draft ? "Review article draft" : "Prepare an article"}</h2>
    <p className="mt-3 text-sm leading-7 text-gray">Prepare the public fields used by the current article reader. Body text is rendered as plain text; HTML and embedded markup are not interpreted.</p>
    {draft ? <>
      <p role="status" className="mt-5 rounded-xl border border-amber-300 bg-amber-50 p-4 text-sm leading-6">No article was saved, published or made indexable. The canonical path and search snippet below are a local preview only.</p>
      <div className="mt-5 grid gap-5 lg:grid-cols-[1.3fr_0.7fr]">
        <article className="rounded-2xl border border-line p-5"><p className="text-xs font-semibold uppercase tracking-[0.14em] text-accent">Meridian Notes</p><h3 className="mt-3 font-serif text-3xl leading-tight text-navy">{draft.title}</h3><p className="mt-4 text-sm leading-7 text-gray">{draft.excerpt}</p><div className="mt-5 max-h-72 overflow-y-auto whitespace-pre-wrap break-words border-t border-line pt-5 text-sm leading-7 text-gray">{draft.content}</div></article>
        <aside className="h-fit rounded-2xl border border-line bg-pale p-5"><p className="text-xs font-semibold uppercase tracking-[0.14em] text-accent">Search preview</p><p className="mt-3 break-all text-xs text-gray">www.meridiansolutions.agency{draft.canonicalPath}</p><h3 className="mt-2 text-lg font-medium text-[#1a0dab]">{draft.title} | Meridian Solutions</h3><p className="mt-1 text-sm leading-6 text-gray">{draft.excerpt}</p><p className="mt-4 text-xs text-gray">Canonical path: {draft.canonicalPath}</p></aside>
      </div>
      <div className="mt-6 flex flex-wrap gap-3"><button type="button" onClick={() => setDraft(null)} className="rounded-xl border border-line px-4 py-3 text-sm font-semibold">Edit draft</button><button type="button" disabled className="rounded-xl bg-navy px-4 py-3 text-sm font-semibold text-white opacity-50">Save draft unavailable</button><button type="button" disabled className="rounded-xl border border-line px-4 py-3 text-sm font-semibold text-gray opacity-60">Publish unavailable</button></div>
      <p className="mt-3 text-xs leading-5 text-gray">Slug uniqueness, author attribution, revision history, cover-media policy, publication approval, cache invalidation and redirects must be connected before publication.</p>
    </> : <form onSubmit={review} className="mt-5 space-y-5">
      {error && <p role="alert" className="text-sm text-red-700">{error}</p>}
      <label className="block text-sm font-semibold">Article title<input required minLength={12} maxLength={120} value={title} onChange={event => setTitle(event.target.value)} className={field}/></label>
      <label className="block text-sm font-semibold">URL slug<input required maxLength={120} pattern="[a-z0-9]+(-[a-z0-9]+)*" value={slug} onChange={event => setSlug(event.target.value.toLowerCase())} className={field}/><span className="mt-1 block text-xs font-normal text-gray">Changing an existing published slug will later require a verified redirect.</span></label>
      <label className="block text-sm font-semibold">Excerpt and search description<textarea required minLength={40} maxLength={320} rows={3} value={excerpt} onChange={event => setExcerpt(event.target.value)} className={field}/><span className="mt-1 block text-xs font-normal text-gray">40–320 characters.</span></label>
      <label className="block text-sm font-semibold">Article body<textarea required minLength={100} maxLength={20000} rows={12} value={content} onChange={event => setContent(event.target.value)} className={field}/><span className="mt-1 block text-xs font-normal text-gray">100–20,000 characters; plain text only in the current reader.</span></label>
      <button type="submit" className="rounded-xl bg-navy px-4 py-3 text-sm font-semibold text-white">Review article draft</button>
    </form>}
  </section>;
}
