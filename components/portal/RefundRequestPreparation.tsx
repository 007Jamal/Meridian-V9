"use client";

import { useState, type FormEvent } from "react";
import { reviewRefundRequestDraft } from "@/lib/refund-request-preparation-policy";

export default function RefundRequestPreparation({
  invoiceNumber,
  paymentId,
  paymentAmount,
  currency,
  recordedStatus,
}: {
  invoiceNumber: string;
  paymentId: string;
  paymentAmount: string;
  currency: string;
  recordedStatus: string;
}) {
  const [amount, setAmount] = useState("");
  const [reason, setReason] = useState("");
  const [review, setReview] = useState<{ amount: string; reason: string } | null>(null);
  const [error, setError] = useState("");

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const result = reviewRefundRequestDraft({ amount, reason }, paymentAmount);
    if (!result.ok) {
      setError(result.error);
      setReview(null);
      return;
    }
    setAmount(result.draft.amount);
    setReason(result.draft.reason);
    setReview(result.draft);
    setError("");
  }

  return <section aria-labelledby="refund-request-heading" className="rounded-2xl border border-line bg-white p-5 sm:p-7">
    <h2 id="refund-request-heading" className="font-serif text-2xl text-navy">Prepare a refund request</h2>
    <p className="mt-3 text-sm leading-7 text-gray">This request is tied to the recorded payment below. Preparation does not establish refund eligibility, submit a request, contact Paystack or return funds.</p>
    <dl className="mt-5 grid gap-4 rounded-xl bg-pale p-4 text-sm sm:grid-cols-2">
      <div><dt className="text-gray">Invoice</dt><dd className="mt-1 font-semibold text-navy">{invoiceNumber}</dd></div>
      <div><dt className="text-gray">Recorded payment status</dt><dd className="mt-1 font-semibold text-navy">{recordedStatus}</dd></div>
      <div className="sm:col-span-2"><dt className="text-gray">Payment record</dt><dd className="mt-1 break-all font-semibold text-navy">{paymentId}</dd></div>
    </dl>

    {review ? <div className="mt-5 space-y-5">
      <p role="status" className="rounded-xl border border-amber-300 bg-amber-50 p-4 text-sm leading-6">Local review only. This request was not saved or sent; no refund was approved or processed.</p>
      <dl className="space-y-4 rounded-xl border border-line p-5 text-sm">
        <div><dt className="text-gray">Requested amount</dt><dd className="mt-1 font-semibold text-navy">{review.amount} {currency}</dd></div>
        <div><dt className="text-gray">Reason</dt><dd className="mt-1 whitespace-pre-wrap break-words text-navy">{review.reason}</dd></div>
      </dl>
      <div className="flex flex-wrap gap-3"><button type="button" onClick={() => setReview(null)} className="rounded-xl border border-line px-4 py-3 text-sm font-semibold">Edit request</button><button type="button" disabled className="rounded-xl bg-navy px-4 py-3 text-sm font-semibold text-white opacity-50">Submit refund request unavailable</button></div>
    </div> : <form onSubmit={submit} className="mt-5 space-y-5">
      {error && <p role="alert" className="text-sm text-red-800">{error}</p>}
      <div><label htmlFor="refund-request-amount" className="text-sm font-semibold text-navy">Requested amount ({currency})</label><p id="refund-request-amount-help" className="mt-1 text-xs leading-5 text-gray">Enter a positive exact amount no greater than the recorded payment. Meridian must review eligibility and any previous refunds separately.</p><input id="refund-request-amount" inputMode="decimal" autoComplete="off" value={amount} onChange={event => setAmount(event.target.value)} maxLength={43} className="mt-2 block min-h-11 w-full rounded-xl border border-line bg-white px-4 py-3 text-sm text-navy" aria-describedby="refund-request-amount-help"/></div>
      <div><label htmlFor="refund-request-reason" className="text-sm font-semibold text-navy">Reason for request</label><textarea id="refund-request-reason" value={reason} onChange={event => setReason(event.target.value)} maxLength={1000} rows={5} className="mt-2 block w-full rounded-xl border border-line bg-white px-4 py-3 text-sm text-navy" aria-describedby="refund-request-reason-help"/><p id="refund-request-reason-help" className="mt-2 text-xs leading-5 text-gray">20–1000 characters. Do not include card numbers or security codes.</p></div>
      <button type="submit" className="rounded-xl bg-navy px-4 py-3 text-sm font-semibold text-white">Review refund request</button>
    </form>}
  </section>;
}
