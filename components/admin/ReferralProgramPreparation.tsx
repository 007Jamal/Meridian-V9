"use client";

import { useState, type FormEvent } from "react";
import { referralProgramDraftMarkdown, referralProgramFields, reviewReferralProgramDraft, type ReferralProgramDraft } from "@/lib/referral-program-preparation-policy";

const emptyDraft = { ...Object.fromEntries(referralProgramFields.map(field => [field.key, ""])), versionLabel: "", approvalRoute: "", effectiveDate: "" } as ReferralProgramDraft;
const fieldClass = "mt-2 block w-full rounded-xl border border-line bg-white px-4 py-3 text-sm text-navy";

export default function ReferralProgramPreparation() {
  const [draft, setDraft] = useState<ReferralProgramDraft>(emptyDraft);
  const [review, setReview] = useState<ReferralProgramDraft | null>(null);
  const [error, setError] = useState("");
  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const result = reviewReferralProgramDraft(draft);
    if (!result.ok) { setError(result.error); return; }
    setDraft(result.draft); setReview(result.draft); setError("");
  }
  function downloadReviewCopy() {
    if (!review) return;
    const blob = new Blob([referralProgramDraftMarkdown(review)], { type: "text/markdown;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `meridian-referral-terms-${review.versionLabel}.md`;
    link.click();
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
  }
  return <section className="rounded-2xl border border-line bg-white p-5 sm:p-7">
    <h2 className="font-serif text-2xl">Program terms preparation</h2>
    {review ? <div className="mt-5 space-y-5"><p role="status" className="rounded-xl bg-pale p-4 text-sm leading-7">These referral terms are prepared in this page only. They have not been saved, approved, published or activated.</p><dl className="space-y-4">{referralProgramFields.map(field => <div key={field.key}><dt className="text-xs font-semibold uppercase tracking-wide text-gray">{field.label}</dt><dd className="mt-2 whitespace-pre-wrap break-words text-sm leading-7 text-navy">{review[field.key]}</dd></div>)}<div><dt className="text-xs font-semibold uppercase tracking-wide text-gray">Proposed version</dt><dd className="mt-2 text-sm leading-7 text-navy">{review.versionLabel}</dd></div><div><dt className="text-xs font-semibold uppercase tracking-wide text-gray">Approval route</dt><dd className="mt-2 whitespace-pre-wrap break-words text-sm leading-7 text-navy">{review.approvalRoute}</dd></div><div><dt className="text-xs font-semibold uppercase tracking-wide text-gray">Proposed effective date</dt><dd className="mt-2 text-sm leading-7 text-navy">{review.effectiveDate}</dd></div></dl><p className="rounded-xl border border-amber-300 bg-amber-50 p-4 text-sm leading-6">The selected approval route is a proposal only. A separate authorized reviewer must approve; the preparer cannot approve their own terms.</p><div className="flex flex-wrap gap-3"><button type="button" onClick={() => setReview(null)} className="rounded-xl border border-line px-4 py-3 text-sm font-semibold">Edit preparation</button><button type="button" onClick={downloadReviewCopy} className="rounded-xl border border-line px-4 py-3 text-sm font-semibold">Download unapproved review copy</button><button type="button" disabled className="rounded-xl bg-navy px-4 py-3 text-sm font-semibold text-white opacity-50">Save and activate unavailable</button></div></div> : <form onSubmit={submit} className="mt-5 space-y-5"><p className="text-sm leading-7 text-gray">The architecture does not define referral eligibility, attribution, reward, payout or participant terms. Fill each decision with approved business terms. No defaults are preselected and this draft stays in browser memory.</p>{referralProgramFields.map(field => <label key={field.key} className="block text-sm font-semibold">{field.label}<span className="mt-1 block text-xs font-normal leading-6 text-gray">{field.help}</span><textarea required minLength={8} maxLength={2000} rows={3} value={draft[field.key]} onChange={event => setDraft(current => ({ ...current, [field.key]: event.target.value }))} className={fieldClass}/></label>)}<label className="block text-sm font-semibold">Proposed version<input required type="text" pattern="[A-Za-z0-9][A-Za-z0-9._-]{0,39}" title="Use 1–40 letters, numbers, dots, underscores or hyphens." maxLength={40} value={draft.versionLabel} onChange={event => setDraft(current => ({ ...current, versionLabel: event.target.value }))} className={fieldClass}/></label><label className="block text-sm font-semibold">Approval route<span className="mt-1 block text-xs font-normal leading-6 text-gray">Identify the required business/legal reviewer route. The final reviewer must be authorized and different from the preparer.</span><textarea aria-label="Approval route" required minLength={8} maxLength={500} rows={2} value={draft.approvalRoute} onChange={event => setDraft(current => ({ ...current, approvalRoute: event.target.value }))} className={fieldClass}/></label><label className="block text-sm font-semibold">Proposed effective date<input required type="date" value={draft.effectiveDate} onChange={event => setDraft(current => ({ ...current, effectiveDate: event.target.value }))} className={fieldClass}/></label>{error && <p role="alert" className="text-sm text-red-800">{error}</p>}<button type="submit" className="rounded-xl bg-navy px-4 py-3 text-sm font-semibold text-white">Review program terms</button></form>}
  </section>;
}
