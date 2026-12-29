import type { paymentProviderReadiness } from "@/lib/payment-provider-readiness";

type PaymentProviderReadiness = ReturnType<typeof paymentProviderReadiness>;

const steps = [
  {
    key: "checkoutInitializerImplemented",
    title: "1. Authorize and initialize checkout",
    detail: "The server must verify invoice ownership or organization membership, issued status and current balance, then persist one payment attempt with its exact amount, currency and unique reference.",
  },
  {
    key: "signedWebhookRouteImplemented",
    title: "2. Verify signed Paystack events",
    detail: "A webhook route must validate the signature against the exact raw body, accept supported charge events only, and persist event/reference identity for safe retries.",
  },
  {
    key: "durableSettlementImplemented",
    title: "3. Settle once and issue one receipt",
    detail: "The transaction must match the stored attempt's reference, exact amount and currency, update payment and invoice or milestone together, and create one receipt and notification event.",
  },
  {
    key: "refundProcessingImplemented",
    title: "4. Process refunds and adjustments safely",
    detail: "Record requests, independent approval, provider result and reversals as linked financial events. Preserve the original payment and reject amounts above the verified refundable balance.",
  },
  {
    key: "reconciliationImplemented",
    title: "5. Reconcile provider settlement evidence",
    detail: "Match gross amount, fees, net settlement, currency and settlement date against provider evidence; keep exceptions open until an authorized resolution is recorded.",
  },
  {
    key: "taxReportingImplemented",
    title: "6. Produce traceable tax and finance reports",
    detail: "Use approved jurisdiction and rate rules, exact source amounts and currency, and preserve the records and report lineage used for each result.",
  },
  {
    key: "sandboxAcceptanceVerified",
    title: "7. Pass sandbox and staging acceptance",
    detail: "Verify success, failure, invalid signature, mismatched amount/currency, duplicate and concurrent delivery, retry, receipt, refund and reconciliation recovery before enabling checkout.",
  },
] as const;

export default function PaymentIntegrationReadiness({ readiness }: { readiness: PaymentProviderReadiness }) {
  return <section aria-label="Paystack integration gates" className="rounded-2xl border border-line bg-white p-5 sm:p-6">
    <h2 className="font-serif text-2xl text-navy">Paystack integration gates</h2>
    <p className="mt-2 max-w-3xl text-sm leading-6 text-gray">Checkout stays disabled until each server and provider step is implemented and accepted. Configuration presence is recorded separately from a successful connection.</p>
    <ol className="mt-5 grid gap-3">
      {steps.map(step => {
        const ready = readiness[step.key];
        const status = ready ? "Verified" : step.key === "sandboxAcceptanceVerified" ? "Not run" : step.key === "checkoutInitializerImplemented" ? "Route not connected" : "Not implemented";
        return <li key={step.key} className="rounded-xl border border-line bg-pale/40 p-4">
          <div className="flex flex-wrap items-center justify-between gap-3"><h3 className="text-sm font-semibold text-navy">{step.title}</h3><span className={ready ? "rounded-full bg-green-50 px-3 py-1 text-xs font-semibold text-green-800" : "rounded-full bg-amber-50 px-3 py-1 text-xs font-semibold text-amber-900"}>{status}</span></div>
          <p className="mt-2 text-sm leading-6 text-gray">{step.detail}</p>
        </li>;
      })}
    </ol>
    <p className="mt-4 text-xs leading-5 text-gray">The server-only Paystack initialize/verify client and HMAC/payment-match policies have local mock or policy tests. No app route calls the provider client yet, and no webhook route uses the HMAC policy. Checkout, durable settlement, refunds, reconciliation and tax reporting are not connected here. No payment or refund is initiated from this page.</p>
  </section>;
}
