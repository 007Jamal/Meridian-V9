import Link from "next/link";
import { notFound } from "next/navigation";
import RefundRequestPreparation from "@/components/portal/RefundRequestPreparation";
import PortalWorkspaceState from "@/components/portal/PortalWorkspaceState";
import { loadClientInvoice } from "@/lib/client-invoice-data";
import { isUuid } from "@/lib/client-commercial-policy";
import { paymentStatus } from "@/lib/portal-overview-policy";

export default async function RefundRequestPage({ searchParams }: { searchParams: Promise<{ invoice?: string | string[]; payment?: string | string[] }> }) {
  const params = await searchParams;
  const invoiceId = typeof params.invoice === "string" ? params.invoice : "";
  const paymentId = typeof params.payment === "string" ? params.payment : "";
  if (!isUuid(invoiceId) || !isUuid(paymentId)) notFound();

  const result = await loadClientInvoice(invoiceId);
  if (!result.ok) {
    if (result.status === 404) notFound();
    return <PortalWorkspaceState error title="Refund request preparation unavailable" description="We could not verify the invoice and payment that this preparation must refer to." href={`/portal/payments/refund-request?invoice=${invoiceId}&payment=${paymentId}`} label="Try again"/>;
  }
  const payment = result.data.payments.find(row => row.id === paymentId);
  if (!payment) notFound();

  return <div className="mx-auto max-w-3xl space-y-6">
    <Link href={`/portal/payments/invoice/${invoiceId}`} className="text-sm font-semibold text-accent">Back to payment history</Link>
    <header><p className="text-xs font-semibold uppercase tracking-[0.14em] text-accent">Billing support</p><h1 className="mt-2 font-serif text-4xl text-navy">Refund request preparation</h1><p className="mt-3 text-sm leading-7 text-gray">Review a request against a payment record available through this invoice. The review below stays in this page only.</p></header>
    <RefundRequestPreparation invoiceNumber={result.data.invoice.invoice_number} paymentId={payment.id} paymentAmount={payment.amount} currency={payment.currency} recordedStatus={paymentStatus(payment.status).label}/>
    <p className="text-sm leading-7 text-gray">If you need help understanding the payment first, <Link href="/portal/support/new" className="font-semibold text-accent">prepare a payment question</Link>.</p>
  </div>;
}
