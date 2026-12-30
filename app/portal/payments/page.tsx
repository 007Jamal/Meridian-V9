import Link from "next/link";
import { loadClientInvoices } from "@/lib/client-invoice-data";
import { loadPaymentReturn } from "@/lib/portal-overview-data";
import { paymentReference } from "@/lib/portal-overview-policy";
import { portalPage } from "@/lib/portal-workspace-policy";
import PortalWorkspaceState from "@/components/portal/PortalWorkspaceState";
import PortalPagination from "@/components/portal/PortalPagination";
import PaymentVerification from "@/components/portal/PaymentVerification";
export default async function PaymentsPage({ searchParams }: { searchParams: Promise<{ reference?: string | string[]; page?: string | string[] }> }) {
  const params = await searchParams, page = portalPage(params.page), reference = paymentReference(params.reference);
  const [result, returned] = await Promise.all([loadClientInvoices(page), reference ? loadPaymentReturn(reference) : null]);
  return <div className="space-y-7"><header><p className="text-xs font-semibold uppercase tracking-[0.14em] text-accent">Billing</p><h1 className="mt-2 font-serif text-4xl text-navy">Payments and receipts</h1><p className="mt-3 max-w-2xl text-sm leading-7 text-gray">Review payment and receipt records by invoice. A payment return link does not confirm settlement or activate a project.</p></header>
    {params.reference !== undefined && !reference && <PortalWorkspaceState error title="Invalid payment reference" description="This return link has an invalid reference. Open your invoice to review the recorded payment status."/>}
    {reference && returned && <PaymentVerification key={reference} reference={reference} initial={returned.ok ? { status: returned.status, invoiceId: returned.invoiceId } : returned.status === 404 ? null : "unavailable"}/>}
    {!result.ok ? <PortalWorkspaceState error title="Payment history unavailable" description="We could not load the invoices that authorize your payment history. Please try again." href={`/portal/payments?page=${page}`} label="Try again"/> : <>
      {result.invoices.length ? <section aria-label="Billing history by invoice" className="divide-y divide-line overflow-hidden rounded-2xl border border-line bg-white">{result.invoices.map(invoice => <Link key={invoice.id} href={`/portal/payments/invoice/${invoice.id}`} className="block p-5 hover:bg-pale sm:p-6"><h2 className="break-words text-sm font-semibold text-navy">{invoice.invoice_number}</h2>{invoice.description && <p className="mt-2 break-words text-sm leading-6 text-gray">{invoice.description}</p>}<p className="mt-3 text-xs font-semibold text-accent">Review payments and receipts</p></Link>)}</section> : <PortalWorkspaceState title="No invoice history on this page" description="Payment and receipt records become available through invoices shared with your account or active organization."/>}
      <PortalPagination page={page} hasMore={result.hasMore} base="/portal/payments" label="Billing history pages"/>
    </>}
    <nav aria-label="Billing workspaces" className="flex flex-wrap gap-4 text-sm font-semibold text-accent"><Link href="/portal/invoices">Your invoices</Link><Link href="/portal/support/new">Prepare a billing question</Link></nav>
  </div>;
}
