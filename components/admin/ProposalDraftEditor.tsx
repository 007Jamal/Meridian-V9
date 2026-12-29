"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { parseProposalDraft, proposalCurrencies } from "@/lib/proposal-draft-policy";
import { inquiryProposalSeed, type InquiryProposalSource } from "@/lib/inquiry-policy";

export type ProposalDraft = {
  id: string; proposal_number: string; title: string; summary: string | null; scope: string | null;
  deliverables: unknown; exclusions: unknown; total_amount: string | null; currency: string;
  expires_at: string | null; updated_at: string; status: string; issued_at: string | null;
};

function lines(value: unknown) { return Array.isArray(value) ? value.filter(item => typeof item === "string").join("\n") : ""; }

export default function ProposalDraftEditor({ initial, editable = true, ownerLabel, source }: { initial?: ProposalDraft; editable?: boolean; ownerLabel?: string; source?: InquiryProposalSource }) {
  const seed = source ? inquiryProposalSeed(source) : undefined;
  const [error, setError] = useState("");
  const [reviewedDraft, setReviewedDraft] = useState<Record<string, unknown> | null>(null);
  const [ownerKind, setOwnerKind] = useState("client");
  const [ownerId, setOwnerId] = useState("");
  const [query, setQuery] = useState("");
  const [search, setSearch] = useState("");
  const [options, setOptions] = useState<{ id: string; label: string }[]>([]);
  const [lookupError, setLookupError] = useState("");
  const [loading, setLoading] = useState(false);
  const [title, setTitle] = useState(initial?.title ?? seed?.title ?? "");
  const [summary, setSummary] = useState(initial?.summary ?? seed?.summary ?? "");
  const [scope, setScope] = useState(initial?.scope ?? seed?.scope ?? "");
  const [deliverables, setDeliverables] = useState(lines(initial?.deliverables));
  const [exclusions, setExclusions] = useState(lines(initial?.exclusions));
  const [amount, setAmount] = useState(initial?.total_amount ?? "");
  const [currency, setCurrency] = useState(initial?.currency ?? "NGN");
  const [expiry, setExpiry] = useState(initial?.expires_at ? new Date(initial.expires_at).toISOString().slice(0, 16) : "");
  useEffect(() => {
    if (initial) return;
    const controller = new AbortController();
    setLoading(true); setLookupError("");
    fetch(`/api/admin/proposals?lookup=${ownerKind}&q=${encodeURIComponent(search)}`, { signal: controller.signal })
      .then(async response => {
        const body = await response.json();
        if (!response.ok) throw new Error(typeof body.error === "string" ? body.error : "Recipients could not be loaded.");
        if (!controller.signal.aborted) setOptions(body.options ?? []);
      }).catch(reason => { if (!controller.signal.aborted) { setOptions([]); setLookupError(reason instanceof Error ? reason.message : "Recipients could not be loaded."); } })
      .finally(() => { if (!controller.signal.aborted) setLoading(false); });
    return () => controller.abort();
  }, [initial, ownerKind, search]);

  const simpleTerms = !initial || [initial.deliverables, initial.exclusions].every(value => Array.isArray(value) && value.every(item => typeof item === "string"));
  const canEdit = editable && simpleTerms;
  function submit(event: React.FormEvent) {
    event.preventDefault();
    if (!canEdit || reviewedDraft) return;
    const split = (text: string) => text.split(/\r?\n/).map(line => line.trim()).filter(Boolean);
    const fields = { title, summary, scope, deliverables: split(deliverables), exclusions: split(exclusions), total_amount: amount, currency, expires_at: expiry ? `${expiry}:00.000Z` : null };
    const candidate = initial ? fields : { ...fields, owner_kind: ownerKind, owner_id: ownerId, ...(source ? { inquiry_id: source.id } : {}) };
    const result = parseProposalDraft(candidate, initial ? "update" : "create");
    if (!result.ok) { setError(result.error); return; }
    setReviewedDraft(result.payload); setError("");
  }
  const input = "mt-2 w-full rounded-lg border border-line bg-white px-3 py-2.5 text-sm text-navy disabled:bg-pale";
  if (!simpleTerms) return <section className="rounded-2xl border border-line bg-white p-6"><p className="text-sm">This proposal contains structured terms. Review its original document before preparing a revision.</p><Link href="/admin/proposals" className="mt-4 inline-block text-sm font-semibold text-accent">Back to proposals</Link></section>;
  return <form onSubmit={submit} className="space-y-6 rounded-2xl border border-line bg-white p-5 sm:p-7">
    <p role="note" className="rounded-lg border border-amber-300 bg-amber-50 p-4 text-sm leading-6 text-gray">This is local preparation only. Reviewing here does not create or update a proposal, notify a recipient or issue terms.</p>
    {source && <p className="rounded-lg bg-pale p-4 text-sm">Prepared from the enquiry for <Link href={`/admin/inquiries/${source.id}`} className="font-semibold text-accent">{source.business_name || source.name}</Link>. Confirm the recipient and review the terms in this page.</p>}
    {!canEdit && <p className="rounded-lg bg-pale p-4 text-sm">This proposal is read-only. Issued terms are retained for the client record.</p>}
    {initial && <p className="text-sm text-gray">Recipient: <span className="font-medium text-navy">{ownerLabel || "Unavailable"}</span></p>}
    <fieldset disabled={!canEdit || reviewedDraft !== null} className="space-y-5">
      <legend className="sr-only">Proposal details</legend>
      {!initial && <section className="space-y-4 border-b border-line pb-5" aria-label="Proposal recipient">
        <label className="block text-sm font-medium">Recipient type<select className={input} value={ownerKind} onChange={e => { setOwnerKind(e.target.value); setOwnerId(""); setQuery(""); setSearch(""); }}><option value="client">Individual client</option><option value="organization">Organization</option></select></label>
        <div className="flex items-end gap-3"><label className="block min-w-0 flex-1 text-sm font-medium">Search recipients by name<input className={input} maxLength={100} value={query} onChange={e => setQuery(e.target.value)} onKeyDown={e => { if (e.key === "Enter") { e.preventDefault(); setOwnerId(""); setSearch(query.trim()); } }} /></label><button type="button" disabled={loading} onClick={() => { setOwnerId(""); setSearch(query.trim()); }} className="rounded-lg border border-line px-4 py-2.5 text-sm">Search</button></div>
        {lookupError && <p role="alert" className="text-sm text-red-700">{lookupError}</p>}
        <label className="block text-sm font-medium">Recipient<select aria-label="Recipient" required className={input} value={ownerId} disabled={loading} onChange={e => setOwnerId(e.target.value)}><option value="">{loading ? "Loading recipients…" : "Choose a recipient"}</option>{options.map(option => <option key={option.id} value={option.id}>{option.label}</option>)}</select></label>
        {!loading && !lookupError && !options.length && <p className="text-sm text-gray">No matching recipients. Try another name.</p>}
      </section>}
      <label className="block text-sm font-medium">Title<input aria-label="Title" required minLength={3} maxLength={180} className={input} value={title} onChange={e => setTitle(e.target.value)} /></label>
      <label className="block text-sm font-medium">Summary<textarea aria-label="Summary" maxLength={4000} rows={3} className={input} value={summary} onChange={e => setSummary(e.target.value)} /></label>
      <label className="block text-sm font-medium">Scope<textarea aria-label="Scope" maxLength={30000} rows={7} className={input} value={scope} onChange={e => setScope(e.target.value)} /></label>
      <label className="block text-sm font-medium">Deliverables <span className="font-normal text-gray">(one per line)</span><textarea aria-label="Deliverables (one per line)" rows={5} className={input} value={deliverables} onChange={e => setDeliverables(e.target.value)} /></label>
      <label className="block text-sm font-medium">Exclusions <span className="font-normal text-gray">(one per line)</span><textarea aria-label="Exclusions (one per line)" rows={4} className={input} value={exclusions} onChange={e => setExclusions(e.target.value)} /></label>
      <div className="grid gap-5 sm:grid-cols-2"><label className="block text-sm font-medium">Currency<select className={input} value={currency} onChange={e => setCurrency(e.target.value)}>{proposalCurrencies.map(value => <option key={value}>{value}</option>)}</select></label><label className="block text-sm font-medium">Total amount <span className="font-normal text-gray">(optional for drafts)</span><input inputMode="decimal" placeholder="0.00" className={input} value={amount} onChange={e => setAmount(e.target.value)} /></label></div>
      <label className="block text-sm font-medium">Expiry <span className="font-normal text-gray">(UTC, optional)</span><input type="datetime-local" step="60" className={input} value={expiry} onChange={e => setExpiry(e.target.value)} /></label>
    </fieldset>
    {reviewedDraft && <section aria-label="Proposal draft review" className="rounded-xl border border-line bg-pale p-4"><p role="status" className="text-sm font-semibold text-navy">Local proposal draft reviewed · not saved, issued or sent</p><dl className="mt-4 grid gap-3 text-sm sm:grid-cols-2"><div><dt className="text-xs text-gray">Recipient</dt><dd className="mt-1 font-semibold">{initial ? ownerLabel || "Unavailable" : options.find(option => option.id === ownerId)?.label || "Unavailable"}</dd></div><div><dt className="text-xs text-gray">Title</dt><dd className="mt-1 font-semibold">{String(reviewedDraft.title ?? "")}</dd></div><div><dt className="text-xs text-gray">Quoted total</dt><dd className="mt-1 font-semibold">{reviewedDraft.total_amount === null ? "Not specified" : `${String(reviewedDraft.currency)} ${String(reviewedDraft.total_amount)}`}</dd></div><div><dt className="text-xs text-gray">Deliverables</dt><dd className="mt-1 font-semibold">{Array.isArray(reviewedDraft.deliverables) ? reviewedDraft.deliverables.length : 0}</dd></div></dl><button type="button" onClick={() => setReviewedDraft(null)} className="mt-4 rounded-lg border border-line bg-white px-4 py-3 text-sm font-semibold">Edit preparation</button></section>}
    {error && <p role="alert" className="rounded-lg bg-red-50 p-4 text-sm text-red-800">{error}</p>}
    <div className="flex flex-wrap items-center gap-4">{canEdit && (reviewedDraft ? <button type="button" onClick={() => setReviewedDraft(null)} className="rounded-lg border border-line px-4 py-3 text-sm font-semibold">Edit draft</button> : <button type="submit" disabled={!initial && !ownerId} className="rounded-lg bg-navy px-5 py-3 text-sm font-semibold text-white disabled:opacity-50">Review draft</button>)}<Link href="/admin/proposals" className="text-sm font-semibold text-accent">Back to proposals</Link></div>
  </form>;
}
