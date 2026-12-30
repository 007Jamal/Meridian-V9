"use client";

import { useState } from "react";
import Link from "next/link";
import { formatInvoiceMoney } from "@/lib/client-invoice-policy";
import { checkoutReview } from "@/lib/payment-preparation-policy";

export default function PayInvoiceButton({ amount, currency, itemLabel }: { amount: string; currency: string; itemLabel: string }) {
  const [reviewing, setReviewing] = useState(false);
  const prepared = checkoutReview({ amount, currency, itemLabel });
  if (!prepared.ok) return <p role="status" className="max-w-sm text-xs leading-5 text-gray">Payment review unavailable because the amount or currency could not be verified. No payment request was sent.</p>;

  if (reviewing) return <section aria-label="Payment review" className="w-full rounded-xl border border-line bg-pale p-4 sm:max-w-sm">
    <h3 className="text-sm font-semibold text-navy">Review payment</h3>
    <p className="mt-2 text-xs leading-5 text-gray">This review uses the amount recorded on the authorized invoice or milestone. It has not started checkout, contacted Paystack or reserved this amount.</p>
    <dl className="mt-4 space-y-3 text-sm"><div><dt className="text-xs text-gray">Payment for</dt><dd className="mt-1 break-words font-semibold text-navy">{prepared.draft.itemLabel}</dd></div><div><dt className="text-xs text-gray">Amount due</dt><dd className="mt-1 font-semibold text-navy">{formatInvoiceMoney(prepared.draft.amount, prepared.draft.currency)} <span className="text-xs font-normal">({prepared.draft.amount} {prepared.draft.currency})</span></dd></div></dl>
    <div className="mt-4 flex flex-wrap gap-2"><button type="button" onClick={() => setReviewing(false)} className="rounded-full border border-line bg-white px-4 py-2 text-sm font-semibold text-navy">Back</button><button type="button" disabled className="rounded-full bg-navy px-4 py-2 text-sm font-semibold text-white opacity-60">Continue to Paystack unavailable</button></div>
    <p role="status" className="mt-3 text-xs leading-5 text-gray">Checkout is disabled until secure initialization, server-side balance checks and signed settlement are connected. If you need to arrange payment, prepare a billing question for Meridian.</p>
    <Link href="/portal/support/new?topic=payment" className="mt-3 inline-flex rounded-lg border border-line bg-white px-3 py-2 text-xs font-semibold text-accent">Ask Meridian about payment</Link>
  </section>;

  return <div className="max-w-sm"><button type="button" onClick={() => setReviewing(true)} aria-label={`Review payment for ${prepared.draft.itemLabel}`} className="rounded-full bg-navy px-5 py-3 text-sm font-semibold text-white">Review payment</button><p className="mt-2 text-xs leading-5 text-gray">Review the recorded amount before checkout becomes available. No payment request is sent.</p></div>;
}
