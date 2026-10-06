"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { createClient } from "@/lib/supabase/client";

export default function PaymentVerification({ paymentId, initialStatus, invoiceId }: { paymentId: string; initialStatus: string; invoiceId: string | null }) {
  const [status, setStatus] = useState(initialStatus);
  const [attempts, setAttempts] = useState(0);

  useEffect(() => {
    if (status === "successful" || status === "failed" || status === "cancelled" || status === "refunded" || attempts >= 10) return;
    const timer = window.setTimeout(async () => {
      const supabase = createClient();
      const { data } = await supabase.from("payments").select("status").eq("id", paymentId).maybeSingle();
      if (data?.status) setStatus(String(data.status));
      setAttempts((value) => value + 1);
    }, 3000);
    return () => window.clearTimeout(timer);
  }, [paymentId, status, attempts]);

  const confirmed = status === "successful";
  const terminalFailure = ["failed", "cancelled", "refunded"].includes(status);

  return (
    <section className="rounded-2xl border border-line bg-white p-5 sm:p-7">
      <p className="text-xs font-semibold uppercase tracking-[0.14em] text-accent">Payment verification</p>
      <h2 className="mt-1 font-serif text-2xl text-navy">
        {confirmed ? "Payment confirmed" : terminalFailure ? "Payment not completed" : "Verifying your payment"}
      </h2>
      <p className="mt-2 max-w-2xl text-sm leading-6 text-gray">
        {confirmed
          ? "Meridian has received confirmation from Paystack. Your receipt will appear on the invoice shortly."
          : terminalFailure
            ? "The payment was not confirmed as successful. You can return to the invoice and try again when appropriate."
            : "Paystack has returned you to Meridian. We are checking the signed payment confirmation before marking anything as paid. You do not need to pay again while this check is running."}
      </p>
      <div className="mt-4 flex flex-wrap gap-3">
        {invoiceId ? <Link href={`/portal/invoices/${invoiceId}`} className="rounded-full border border-line px-4 py-2 text-sm font-semibold text-navy hover:bg-pale">View invoice</Link> : null}
        {confirmed ? <Link href="/portal/payments" className="rounded-full bg-navy px-4 py-2 text-sm font-semibold text-white hover:bg-[#213e68]">View payments</Link> : null}
      </div>
    </section>
  );
}
