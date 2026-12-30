"use client";

import { useState, type FormEvent } from "react";
import { adminRefundDecisionReviewMarkdown } from "@/lib/admin-refund-decision-preparation-policy";

type Recommendation = "approve" | "decline";
type ReviewContext = { recordId: string; paymentId: string; amountLabel: string; requestedAt: string };

export default function RefundDecisionPreparation({ canManage, status, context }: { canManage: boolean; status: string; context: ReviewContext }) {
  const [recommendation, setRecommendation] = useState<Recommendation | null>(null);
  const [reason, setReason] = useState("");
  const [error, setError] = useState("");
  const [review, setReview] = useState(false);
  const pending = status.trim().toLowerCase() === "pending_approval";

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!canManage || !pending) return;
    if (!recommendation) { setError("Choose a recommendation before reviewing it."); return; }
    if (reason.trim().length < 20 || reason.length > 1000) { setError("Explain the recommendation in 20–1000 characters."); return; }
    setError("");
    setReview(true);
  }

  function downloadReviewCopy() {
    if (!review || !recommendation) return;
    const body = adminRefundDecisionReviewMarkdown({ ...context, status, recommendation, rationale: reason });
    const url = URL.createObjectURL(new Blob([body], { type: "text/markdown;charset=utf-8" }));
    const link = document.createElement("a");
    link.href = url;
    link.download = `refund-recommendation-${context.recordId}.md`;
    link.click();
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  if (!canManage || !pending) return <section className="rounded-2xl border border-amber-300 bg-amber-50 p-5 sm:p-7" aria-labelledby="refund-decision-heading">
    <h2 id="refund-decision-heading" className="font-serif text-2xl text-navy">Refund recommendation preparation unavailable</h2>
    <p className="mt-3 text-sm leading-7 text-gray">{!canManage ? "Finance management permission is required to prepare a recommendation." : `The recorded status is ${status}; local review preparation is limited to pending approval records.`}</p>
    <p className="mt-3 text-sm leading-7 text-gray">A recommendation would not approve a refund, change access, call Paystack or establish that funds were returned.</p>
  </section>;

  return <section className="rounded-2xl border border-line bg-white p-5 sm:p-7" aria-labelledby="refund-decision-heading">
    <h2 id="refund-decision-heading" className="font-serif text-2xl text-navy">Prepare a refund recommendation</h2>
    <p className="mt-3 text-sm leading-7 text-gray">Review the request context, not the outcome. This preparation does not save a decision or process a refund.</p>
    {review ? <div className="mt-5 space-y-5">
      <p role="status" className="rounded-xl border border-amber-300 bg-amber-50 p-4 text-sm leading-6">Local review only. No approval, decline, provider call, audit event or client notification was recorded.</p>
      <dl className="space-y-4 rounded-xl border border-line p-5 text-sm"><div><dt className="text-gray">Recommendation</dt><dd className="mt-1 font-semibold text-navy">{recommendation === "approve" ? "Recommend approval for separate processing review" : "Recommend decline"}</dd></div><div><dt className="text-gray">Internal rationale</dt><dd className="mt-1 whitespace-pre-wrap break-words text-navy">{reason.trim()}</dd></div></dl>
      <div className="flex flex-wrap gap-3"><button type="button" onClick={() => setReview(false)} className="rounded-xl border border-line px-4 py-3 text-sm font-semibold">Edit recommendation</button><button type="button" onClick={downloadReviewCopy} className="rounded-xl border border-line px-4 py-3 text-sm font-semibold">Download local review copy</button><button type="button" disabled className="rounded-xl bg-navy px-4 py-3 text-sm font-semibold text-white opacity-50">Record decision unavailable</button></div>
    </div> : <form onSubmit={submit} className="mt-5 space-y-5">
      {error && <p role="alert" className="text-sm text-red-800">{error}</p>}
      <fieldset><legend className="text-sm font-semibold text-navy">Proposed outcome</legend><div className="mt-3 grid gap-3 sm:grid-cols-2"><label className="flex cursor-pointer items-start gap-3 rounded-xl border border-line p-4 text-sm"><input type="radio" name="refund-recommendation" value="approve" checked={recommendation === "approve"} onChange={() => setRecommendation("approve")} className="mt-1 size-4 accent-navy"/><span><strong>Recommend approval</strong><span className="mt-1 block text-gray">A separate authorized step would still need to verify eligibility and provider processing.</span></span></label><label className="flex cursor-pointer items-start gap-3 rounded-xl border border-line p-4 text-sm"><input type="radio" name="refund-recommendation" value="decline" checked={recommendation === "decline"} onChange={() => setRecommendation("decline")} className="mt-1 size-4 accent-navy"/><span><strong>Recommend decline</strong><span className="mt-1 block text-gray">Explain the reason to support a later, reviewable decision.</span></span></label></div></fieldset>
      <div><label htmlFor="refund-recommendation-reason" className="text-sm font-semibold text-navy">Internal rationale</label><textarea id="refund-recommendation-reason" value={reason} onChange={event => setReason(event.target.value)} minLength={20} maxLength={1000} rows={5} className="mt-2 block w-full rounded-xl border border-line bg-white px-4 py-3 text-sm text-navy" aria-describedby="refund-recommendation-reason-help"/><p id="refund-recommendation-reason-help" className="mt-2 text-xs leading-5 text-gray">20–1000 characters. This preparation is not client-visible and is not saved.</p></div>
      <button type="submit" className="rounded-xl bg-navy px-4 py-3 text-sm font-semibold text-white">Review recommendation</button>
    </form>}
  </section>;
}
