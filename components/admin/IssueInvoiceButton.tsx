"use client";

import { useState } from "react";
import { createClient } from "@/lib/supabase/client";

export default function IssueInvoiceButton({ invoiceId }: { invoiceId: string }) {
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");

  async function issue() {
    setBusy(true);
    setMessage("");
    const supabase = createClient();
    const { error } = await supabase.rpc("issue_invoice", { p_invoice_id: invoiceId });
    if (error) {
      setMessage(error.message || "Invoice could not be issued.");
      setBusy(false);
      return;
    }
    window.location.reload();
  }

  return (
    <div className="flex flex-col items-end gap-2">
      <button
        type="button"
        onClick={issue}
        disabled={busy}
        className="rounded-full bg-navy px-4 py-2 text-xs font-semibold text-white hover:bg-[#213e68] disabled:cursor-not-allowed disabled:opacity-50"
      >
        {busy ? "Issuing…" : "Issue invoice"}
      </button>
      {message ? <p className="max-w-xs text-right text-[11px] text-red-700">{message}</p> : null}
    </div>
  );
}
