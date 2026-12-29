"use client";
import Link from "next/link";
import { useEffect, useState } from "react";
import { paymentStatus } from "@/lib/portal-overview-policy";
type Initial = { status: string; invoiceId: string } | null | "unavailable";
export default function PaymentVerification({ reference, initial }: { reference: string; initial: Initial }) {
  const [status, setStatus] = useState(initial && initial !== "unavailable" ? initial.status : null);
  const [invoiceId, setInvoiceId] = useState(initial && initial !== "unavailable" ? initial.invoiceId : null);
  const [unavailable, setUnavailable] = useState(initial === "unavailable"), [attempts, setAttempts] = useState(0), [revision, setRevision] = useState(0);
  useEffect(() => {
    if (unavailable || paymentStatus(status).terminal || attempts >= 10) return;
    let cancelled = false; const controller = new AbortController();
    const timer = window.setTimeout(async () => {
      try {
        const response = await fetch(`/api/client/payment-status?reference=${encodeURIComponent(reference)}`, { cache: "no-store", signal: controller.signal });
        if (response.status === 404) { if (!cancelled) setStatus(null); return; }
        if (!response.ok) throw new Error("Status unavailable");
        const payload = await response.json();
        if (typeof payload.status !== "string" || typeof payload.invoiceId !== "string" || !/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(payload.invoiceId)) throw new Error("Invalid status response");
        if (!cancelled) { setStatus(payload.status); setInvoiceId(payload.invoiceId); }
      } catch { if (!cancelled) setUnavailable(true); }
      finally { if (!cancelled) setAttempts(value => value + 1); }
    }, 3000);
    return () => { cancelled = true; window.clearTimeout(timer); controller.abort(); };
  }, [reference, status, attempts, unavailable, revision]);
  const recorded = status ? paymentStatus(status) : null;
  return <section aria-label="Payment return status" className="rounded-2xl border border-line bg-white p-5 sm:p-7"><p className="text-xs font-semibold uppercase tracking-[0.14em] text-accent">Payment return</p><h2 className="mt-2 font-serif text-2xl text-navy">{unavailable ? "Payment status unavailable" : recorded ? recorded.label : attempts >= 10 ? "Payment status not confirmed" : "Checking Meridian’s payment record"}</h2><p role={unavailable ? "alert" : "status"} className="mt-3 max-w-2xl text-sm leading-7 text-gray">{unavailable ? "We could not verify an authorized payment record. Check billing history or ask Meridian to review it before trying to pay again." : recorded ? "This is Meridian’s recorded payment status. Review the invoice and issued receipt for its billing evidence; this page does not verify provider settlement." : attempts >= 10 ? "No matching authorized payment record was found during these checks. Review the invoice or ask Meridian to check before deciding what to do next." : "We are looking for a payment record linked to your account and an authorized invoice. Returning from a payment page does not confirm success."}</p><div className="mt-5 flex flex-wrap gap-3">{invoiceId && <Link href={`/portal/payments/invoice/${invoiceId}`} className="rounded-xl border border-line px-4 py-2 text-sm font-semibold text-accent">Review payment and receipt records</Link>}<Link href="/portal/payments" className="rounded-xl border border-line px-4 py-2 text-sm font-semibold text-accent">Billing history</Link>{(unavailable || attempts >= 10) && <Link href="/portal/support/new" className="rounded-xl border border-line px-4 py-2 text-sm font-semibold text-accent">Prepare a billing question</Link>}<button type="button" onClick={() => { setStatus(null); setUnavailable(false); setAttempts(0); setRevision(value => value + 1); }} className="rounded-xl border border-line px-4 py-2 text-sm font-semibold text-navy">Check again</button></div></section>;
}
