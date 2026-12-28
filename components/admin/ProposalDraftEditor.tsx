"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { proposalCurrencies } from "@/lib/proposal-draft-policy";
import { inquiryProposalSeed, type InquiryProposalSource } from "@/lib/inquiry-policy";

export type ProposalDraft = {
  id: string; proposal_number: string; title: string; summary: string | null; scope: string | null;
  deliverables: unknown; exclusions: unknown; total_amount: string | null; currency: string;
  expires_at: string | null; updated_at: string; status: string; issued_at: string | null;
};

function lines(value: unknown) { return Array.isArray(value) ? value.filter(item => typeof item === "string").join("\n") : ""; }

export default function ProposalDraftEditor({ initial, editable = true, ownerLabel, source }: { initial?: ProposalDraft; editable?: boolean; ownerLabel?: string; source?: InquiryProposalSource }) {
  const seed = source ? inquiryProposalSeed(source) : undefined;
  const router = useRouter();
  const submitting = useRef(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [saved, setSaved] = useState(false);
  const [conflict, setConflict] = useState(false);
  const [uncertain, setUncertain] = useState(false);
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
  async function submit(event: React.FormEvent) {
    event.preventDefault();
    if (!canEdit || submitting.current || uncertain || conflict) return;
    submitting.current = true; setBusy(true); setError(""); setSaved(false);
    const split = (text: string) => text.split(/\r?\n/).map(line => line.trim()).filter(Boolean);
    const fields = { title, summary, scope, deliverables: split(deliverables), exclusions: split(exclusions), total_amount: amount, currency, expires_at: expiry ? `${expiry}:00.000Z` : null };
    try {
      const response = await fetch("/api/admin/proposals", { method: initial ? "PATCH" : "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify(initial ? { id: initial.id, expected_version: initial.updated_at, fields } : { ...fields, owner_kind: ownerKind, owner_id: ownerId, ...(source ? { inquiry_id: source.id } : {}) }) });
      const body = await response.json();
      if (!response.ok) { setConflict(response.status === 409); setError(body.error || "The draft could not be saved."); return; }
      if (typeof body.id !== "string") throw new Error("Unconfirmed save");
      if (!initial) router.replace(`/admin/proposals/${body.id}`);
      else { setSaved(true); router.refresh(); }
    } catch { setUncertain(true); setError("The save could not be confirmed. Check the proposals list before trying again."); }
    finally { submitting.current = false; setBusy(false); }
  }
  const input = "mt-2 w-full rounded-lg border border-line bg-white px-3 py-2.5 text-sm text-navy disabled:bg-pale";
  if (!simpleTerms) return <section className="rounded-2xl border border-line bg-white p-6"><p className="text-sm">This proposal contains structured terms. Review its original document before preparing a revision.</p><Link href="/admin/proposals" className="mt-4 inline-block text-sm font-semibold text-accent">Back to proposals</Link></section>;
  return <form onSubmit={submit} className="space-y-6 rounded-2xl border border-line bg-white p-5 sm:p-7">
    {source && <p className="rounded-lg bg-pale p-4 text-sm">From the enquiry for <Link href={`/admin/inquiries/${source.id}`} className="font-semibold text-accent">{source.business_name || source.name}</Link>. Confirm the recipient and review the draft terms before saving.</p>}
    {!canEdit && <p className="rounded-lg bg-pale p-4 text-sm">This proposal is read-only. Issued terms are retained for the client record.</p>}
    {initial && <p className="text-sm text-gray">Recipient: <span className="font-medium text-navy">{ownerLabel || "Unavailable"}</span></p>}
    <fieldset disabled={!canEdit || busy || uncertain || conflict} className="space-y-5">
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
    {error && <p role="alert" className="rounded-lg bg-red-50 p-4 text-sm text-red-800">{error}</p>}
    {saved && <p role="status" className="text-sm font-medium text-green-800">Draft saved.</p>}
    <div className="flex flex-wrap items-center gap-4">{canEdit && !conflict && !uncertain && <button type="submit" disabled={busy || (!initial && !ownerId)} className="rounded-lg bg-navy px-5 py-3 text-sm font-semibold text-white disabled:opacity-50">{busy ? "Saving…" : initial ? "Save draft" : "Create draft"}</button>}{conflict && <button type="button" onClick={() => window.location.reload()} className="rounded-lg border border-line px-4 py-3 text-sm font-semibold">Reload proposal</button>}<Link href="/admin/proposals" className="text-sm font-semibold text-accent">Back to proposals</Link></div>
  </form>;
}
