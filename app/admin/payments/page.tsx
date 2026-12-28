import Link from "next/link";
import AdminShell from "@/components/admin/AdminShell";
import { requireAdminAccess } from "@/lib/admin-core";
import { adminPaymentRecord } from "@/lib/admin-payment-policy";
import { financeAmountLabel, financeDateLabel } from "@/lib/admin-finance-overview-policy";
import { operationsPage } from "@/lib/admin-operations-policy";
import { paymentProviderReadiness } from "@/lib/payment-provider-readiness";
import PaymentIntegrationReadiness from "@/components/admin/PaymentIntegrationReadiness";

const pageSize = 25;

export default async function AdminPaymentsPage({ searchParams }: { searchParams: Promise<{ page?: string | string[] }> }) {
  const page = operationsPage((await searchParams).page);
  const access = await requireAdminAccess("finance.view");
  if (!access.allowed) return <AdminShell title="Payments"><section className="rounded-2xl border border-line bg-white p-6"><h1 className="font-serif text-3xl">Payments</h1><p className="mt-3 text-sm text-gray">Finance view permission is required to review payment records.</p></section></AdminShell>;

  const result = await access.supabase.from("payments").select("id,invoice_id,milestone_id,amount,currency,provider,status,created_at,paid_at").order("created_at", { ascending: false }).order("id", { ascending: false }).range((page - 1) * pageSize, (page - 1) * pageSize + pageSize);
  let rows: ReturnType<typeof adminPaymentRecord>[] = [];
  let unavailable = Boolean(result.error);
  if (!unavailable) {
    try { rows = (result.data ?? []).slice(0, pageSize).map(adminPaymentRecord); }
    catch { unavailable = true; }
  }
  const hasMore = !unavailable && (result.data?.length ?? 0) > pageSize;
  const pageHref = (nextPage: number) => `/admin/payments?page=${nextPage}`;
  const readiness = paymentProviderReadiness({ paystackSecretKey: process.env.PAYSTACK_SECRET_KEY });

  return <AdminShell title="Payments"><div className="space-y-6">
    <header><p className="text-xs font-semibold uppercase tracking-[0.14em] text-accent">Finance</p><h1 className="mt-2 font-serif text-4xl">Payment records</h1><p className="mt-3 max-w-3xl text-sm leading-7 text-gray">Review bounded payment records linked to invoices or milestones. A recorded provider status does not prove settlement.</p></header>
    <section aria-label="Payment processing readiness" className="rounded-2xl border border-amber-300 bg-amber-50 p-5"><h2 className="font-semibold">Payment processing is not connected</h2><p className="mt-2 text-sm leading-7 text-gray">Checkout remains disabled. This page reads recorded rows only and cannot initiate, settle or refund payments.</p><p className="mt-4 text-xs font-semibold text-gray">Server credential: {readiness.serverCredentialConfigured ? "Configured · value hidden" : "Not configured"}</p></section>
    <PaymentIntegrationReadiness readiness={readiness}/>
    {unavailable ? <p role="alert" className="rounded-xl border border-red-200 bg-red-50 p-5 text-sm text-red-900">Payment records could not be verified. Try again later; this is not an empty register.</p> : rows.length ? <section aria-label="Payment records" className="divide-y divide-line overflow-hidden rounded-2xl border border-line bg-white">{rows.map(record => <article key={record.id} className="p-5"><div className="flex flex-wrap items-start justify-between gap-3"><div><h2 className="text-sm font-semibold">Payment record</h2><p className="mt-2 break-all text-xs text-gray">Record {record.id}</p><p className="mt-1 text-xs text-gray">Provider: {record.provider}</p>{record.invoiceId ? <Link href={`/admin/invoices/${record.invoiceId}`} className="mt-1 inline-block break-all text-xs font-semibold text-accent">Invoice {record.invoiceId}</Link> : record.milestoneId ? <p className="mt-1 break-all text-xs text-gray">Milestone {record.milestoneId}</p> : <p className="mt-1 text-xs text-gray">Invoice or milestone link not recorded</p>}<Link href={`/admin/payments/${record.id}`} className="mt-3 inline-flex rounded-lg border border-line px-3 py-2 text-xs font-semibold text-accent">Review payment record</Link></div><p className="rounded-full border border-line px-3 py-1 text-xs font-semibold">{record.status}</p></div><dl className="mt-4 grid gap-4 text-xs sm:grid-cols-3"><div><dt className="text-gray">Recorded amount</dt><dd className="mt-1 font-semibold">{financeAmountLabel(record.amount, record.currency)}</dd></div><div><dt className="text-gray">Created</dt><dd className="mt-1 font-semibold">{financeDateLabel(record.createdAt)}</dd></div><div><dt className="text-gray">Paid date recorded</dt><dd className="mt-1 font-semibold">{financeDateLabel(record.paidAt)}</dd></div></dl><p className="mt-4 text-xs text-gray">Provider references and metadata are not shown. Recorded dates and statuses are not settlement verification.</p></article>)}</section> : <section className="rounded-2xl border border-line bg-white p-6"><h2 className="font-serif text-2xl">No payment records on this page</h2><p className="mt-2 text-sm text-gray">No rows were returned for this bounded page.</p></section>}
    {!unavailable && <nav aria-label="Payment record pages" className="flex items-center justify-between gap-3 text-sm">{page > 1 ? <Link href={pageHref(page - 1)} className="font-semibold text-accent">Previous</Link> : <span/>}<span>Page {page} · Up to {pageSize} records</span>{hasMore ? <Link href={pageHref(page + 1)} className="font-semibold text-accent">Next</Link> : <span/>}</nav>}
  </div></AdminShell>;
}
