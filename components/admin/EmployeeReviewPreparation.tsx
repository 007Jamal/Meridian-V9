"use client";

import { useState, type FormEvent } from "react";

type ReviewDraft = {
  period: string;
  meetingDate: string;
  highlights: string;
  growthGoals: string;
  supportNeeded: string;
  nextReviewDate: string;
};

const blank: ReviewDraft = { period: "", meetingDate: "", highlights: "", growthGoals: "", supportNeeded: "", nextReviewDate: "" };
const field = "mt-2 block w-full rounded-xl border border-line bg-white px-4 py-3 text-sm focus:border-accent focus:outline-none focus:ring-2 focus:ring-accent/20";

export default function EmployeeReviewPreparation() {
  const [draft, setDraft] = useState<ReviewDraft>(blank);
  const [review, setReview] = useState<ReviewDraft | null>(null);
  const [error, setError] = useState("");

  function prepare(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (draft.nextReviewDate < draft.meetingDate) {
      setError("The next review date must be on or after the planned discussion date.");
      return;
    }
    setError("");
    setReview({ ...draft, period: draft.period.trim(), highlights: draft.highlights.trim(), growthGoals: draft.growthGoals.trim(), supportNeeded: draft.supportNeeded.trim() });
  }

  function update(key: keyof ReviewDraft, value: string) {
    setDraft(current => ({ ...current, [key]: value }));
  }

  return <section aria-labelledby="employee-review-heading" className="rounded-2xl border border-line bg-white p-5 sm:p-7">
    <h2 id="employee-review-heading" className="font-serif text-2xl">Performance review preparation</h2>
    <p className="mt-3 text-sm leading-7 text-gray">Prepare discussion topics for an employee review. Keep confidential personnel details out of this unsaved draft; no performance evidence, rating or employment decision is recorded.</p>
    {review ? <div className="mt-5 space-y-5">
      <p role="status" className="rounded-xl border border-amber-300 bg-amber-50 p-4 text-sm leading-6">Preparation only: this review plan remains in this page and has not been saved or shared.</p>
      <dl className="grid gap-4 text-sm sm:grid-cols-2">
        <div><dt className="font-semibold">Review period</dt><dd className="mt-1 text-gray">{review.period}</dd></div>
        <div><dt className="font-semibold">Planned discussion</dt><dd className="mt-1 text-gray">{review.meetingDate}</dd></div>
        <div><dt className="font-semibold">Next review</dt><dd className="mt-1 text-gray">{review.nextReviewDate}</dd></div>
        <div><dt className="font-semibold">Highlights to discuss</dt><dd className="mt-1 whitespace-pre-wrap text-gray">{review.highlights}</dd></div>
        <div><dt className="font-semibold">Growth goals</dt><dd className="mt-1 whitespace-pre-wrap text-gray">{review.growthGoals}</dd></div>
        <div><dt className="font-semibold">Support needed</dt><dd className="mt-1 whitespace-pre-wrap text-gray">{review.supportNeeded}</dd></div>
      </dl>
      <div className="flex flex-wrap gap-3"><button type="button" onClick={() => setReview(null)} className="rounded-xl border border-line px-4 py-3 text-sm font-semibold">Edit preparation</button><button type="button" disabled className="rounded-xl bg-navy px-4 py-3 text-sm font-semibold text-white opacity-50">Save review unavailable</button></div>
    </div> : <form onSubmit={prepare} className="mt-5 space-y-5">
      {error && <p role="alert" className="text-sm text-red-700">{error}</p>}
      <div className="grid gap-5 sm:grid-cols-2">
        <label className="block text-sm font-semibold">Review period<input required minLength={3} maxLength={24} value={draft.period} onChange={event => update("period", event.target.value)} placeholder="2026 H1" className={field}/></label>
        <label className="block text-sm font-semibold">Planned discussion date<input required type="date" value={draft.meetingDate} onChange={event => update("meetingDate", event.target.value)} className={field}/></label>
      </div>
      <label className="block text-sm font-semibold">Highlights to discuss<textarea required minLength={8} maxLength={1500} rows={3} value={draft.highlights} onChange={event => update("highlights", event.target.value)} className={field}/></label>
      <label className="block text-sm font-semibold">Growth goals<textarea required minLength={8} maxLength={1500} rows={3} value={draft.growthGoals} onChange={event => update("growthGoals", event.target.value)} className={field}/></label>
      <label className="block text-sm font-semibold">Support needed<textarea required minLength={8} maxLength={1500} rows={3} value={draft.supportNeeded} onChange={event => update("supportNeeded", event.target.value)} className={field}/></label>
      <label className="block text-sm font-semibold">Next review date<input required type="date" min={draft.meetingDate || undefined} value={draft.nextReviewDate} onChange={event => update("nextReviewDate", event.target.value)} className={field}/></label>
      <button type="submit" className="rounded-xl bg-navy px-4 py-3 text-sm font-semibold text-white">Review discussion plan</button>
    </form>}
  </section>;
}
