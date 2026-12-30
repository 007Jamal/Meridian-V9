"use client";

import { useState, type FormEvent } from "react";
import { legalReviewDraftMarkdown, prepareLegalReview, type LegalReviewItem, type LegalReviewState } from "@/lib/legal-review-preparation-policy";

const options: Array<{ value: LegalReviewState; label: string }> = [
  { value: "not_reviewed", label: "Not reviewed" },
  { value: "business_detail_needed", label: "Meridian details needed" },
  { value: "ready_for_counsel", label: "Ready for qualified counsel" },
];
const field = "mt-2 block w-full rounded-xl border border-line bg-white px-4 py-3 text-sm text-navy outline-none focus:border-accent focus:ring-2 focus:ring-accent/20";

export default function LegalReviewPreparation({ items, indemnificationDraft, sourceLabel }: { items: LegalReviewItem[]; indemnificationDraft: string; sourceLabel: string }) {
  const [statesById, setStatesById] = useState<Record<string, LegalReviewState>>(() => Object.fromEntries(items.map(item => [item.id, "not_reviewed"])));
  const [review, setReview] = useState<Record<string, LegalReviewState> | null>(null);
  const [error, setError] = useState("");
  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const result = prepareLegalReview({ items, statesById });
    if (!result.ok) { setError(result.error); setReview(null); return; }
    setReview(result.draft); setError("");
  }
  function downloadReviewCopy() {
    if (!review) return;
    const blob = new Blob([legalReviewDraftMarkdown(items, review, { indemnificationDraft, sourceLabel })], { type: "text/markdown;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = "meridian-terms-privacy-counsel-review.md";
    link.click();
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
  }
  const labelFor = (state: LegalReviewState) => options.find(option => option.value === state)?.label ?? "Unknown";

  return <section aria-labelledby="legal-review-preparation-heading" className="rounded-2xl border border-line bg-white p-5 sm:p-7">
    <h2 id="legal-review-preparation-heading" className="font-serif text-2xl text-navy">Prepare a counsel review checklist</h2>
    <p className="mt-2 text-sm leading-6 text-gray">These local labels organize work only. “Ready for qualified counsel” is not legal approval, publication, consent or evidence that a statement is accurate.</p>
    {review ? <>
      <p role="status" className="mt-4 rounded-xl border border-amber-300 bg-amber-50 p-4 text-sm leading-6">Checklist prepared in this page only. No legal status, publication or acceptance changed.</p>
      <dl className="mt-4 divide-y divide-line rounded-xl border border-line px-4">{items.map(item => <div key={item.id} className="py-4"><dt className="text-sm font-semibold text-navy">{item.label}</dt><dd className="mt-1 text-xs text-gray">{item.area === "terms" ? "Terms" : "Privacy"} · {labelFor(review[item.id])}</dd></div>)}</dl>
      <div className="mt-4 flex flex-wrap gap-3"><button type="button" onClick={() => setReview(null)} className="rounded-xl border border-line px-4 py-3 text-sm font-semibold">Edit checklist</button><button type="button" onClick={downloadReviewCopy} className="rounded-xl border border-line px-4 py-3 text-sm font-semibold">Download unapproved counsel review copy</button><button type="button" disabled className="rounded-xl bg-navy px-4 py-3 text-sm font-semibold text-white opacity-50">Approve or publish unavailable</button></div>
    </> : <form onSubmit={submit} className="mt-4 space-y-4">
      {error && <p role="alert" className="text-sm text-red-800">{error}</p>}
      {items.map(item => <label key={item.id} className="block rounded-xl border border-line p-4 text-sm font-semibold text-navy">{item.label}<span className="mt-1 block text-xs font-normal text-gray">{item.area === "terms" ? "Terms" : "Privacy"}</span><select aria-label={item.label} value={statesById[item.id]} onChange={event => setStatesById(current => ({ ...current, [item.id]: event.target.value as LegalReviewState }))} className={field}>{options.map(option => <option key={option.value} value={option.value}>{option.label}</option>)}</select></label>)}
      <button type="submit" className="rounded-xl bg-navy px-4 py-3 text-sm font-semibold text-white">Review checklist</button>
    </form>}
  </section>;
}
