"use client";

import { useState } from "react";

export default function GenerateInvoiceButton({ invoiceId, disabled }: { invoiceId: string; disabled?: boolean }) {
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");

  async function generate() {
    setBusy(true); setMessage("");
    try {
      const res = await fetch(`/api/admin/invoices/${invoiceId}/generate`, { method: "POST" });
      const body = await res.json();
      if (!res.ok) throw new Error(body.error || "Could not generate invoice");
      setMessage("Invoice document generated.");
      window.location.reload();
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Could not generate invoice");
    } finally { setBusy(false); }
  }

  return <div className="flex flex-col items-end gap-2"><button type="button" onClick={generate} disabled={disabled || busy} className="inline-flex min-h-10 items-center rounded-xl bg-navy px-4 text-xs font-semibold text-white disabled:opacity-50">{busy ? "Generating…" : disabled ? "Invoice generated" : "Generate invoice"}</button>{message ? <p className="text-[11px] text-gray">{message}</p> : null}</div>;
}
