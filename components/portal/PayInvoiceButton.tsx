"use client";

import { useState } from "react";
import { createClient } from "@/lib/supabase/client";

export default function PayInvoiceButton({ invoiceId, amount, milestoneId, label = "Pay now" }: { invoiceId: string; amount: string; milestoneId?: string | null; label?: string }) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function start() {
    setBusy(true);
    setError(null);
    try {
      if (!/^(0|[1-9]\d{0,29})(\.\d{1,12})?$/.test(amount)) throw new Error("The payment amount could not be verified.");
      const supabase = createClient();
      const { data: payment, error: createError } = await supabase.rpc("create_client_payment", {
        p_invoice_id: invoiceId,
        p_amount: amount,
        p_milestone_id: milestoneId ?? null,
      });
      if (createError) throw new Error(createError.message);
      const paymentId = Array.isArray(payment) ? payment[0]?.payment_id : payment?.payment_id;
      if (!paymentId) throw new Error("We could not create the payment session.");

      const { data, error: initError } = await supabase.functions.invoke("paystack-initialize", {
        body: { payment_id: paymentId },
      });
      if (initError) throw new Error(initError.message);
      if (!data?.authorization_url) throw new Error("Paystack did not return a checkout link.");
      window.location.assign(data.authorization_url);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unable to start payment.");
      setBusy(false);
    }
  }

  return <div>
    <button type="button" onClick={start} disabled={busy} className="rounded-full bg-navy px-5 py-3 text-sm font-semibold text-white transition hover:bg-[#213e68] disabled:cursor-not-allowed disabled:opacity-60">
      {busy ? "Opening secure checkout…" : label}
    </button>
    {error ? <p className="mt-2 text-xs text-red-700" role="alert">{error}</p> : null}
  </div>;
}
