import { useId } from "react";

export default function PayInvoiceButton({ label = "Pay now" }: { label?: string }) {
  const statusId = useId();
  return <div className="max-w-sm">
    <button type="button" disabled aria-describedby={statusId} className="rounded-full bg-navy px-5 py-3 text-sm font-semibold text-white opacity-60">
      {label}
    </button>
    <p id={statusId} role="status" className="mt-2 text-xs leading-5 text-gray">
      Online checkout is unavailable while Paystack initialization and payment settlement checks are incomplete. No payment request was sent. Your invoice and payment history remain available here.
    </p>
  </div>;
}
