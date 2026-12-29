import Link from "next/link";
import { redirect } from "next/navigation";
import { getAdminInvoices } from "@/lib/admin-finance";
import { financeAmountLabel } from "@/lib/admin-finance-overview-policy";
import StatusBadge from "@/components/portal/StatusBadge";
import AdminShell from "@/components/admin/AdminShell";
import CommercialNav from "@/components/admin/CommercialNav";
import { operationsPage } from "@/lib/admin-operations-policy";

export default async function AdminInvoicesPage({ searchParams }: { searchParams: Promise<{ page?: string | string[] }> }) {
  const page = operationsPage((await searchParams).page);
  const result = await getAdminInvoices(page);
  if (!result.ok && result.status === 403) redirect("/login?next=/admin/invoices");
  const pageHref = (nextPage: number) => `/admin/invoices?page=${nextPage}`;
  return <AdminShell title="Invoices"><CommercialNav current="billing"/><p className="text-xs font-semibold uppercase tracking-[0.14em] text-accent">Finance</p><h1 className="mt-1 font-serif text-4xl">Invoices</h1><p className="mt-2 text-sm text-gray">Official Meridian invoices and payment records. Showing up to 50 records per page.</p><section aria-label="Invoice records" className="mt-8 overflow-hidden rounded-2xl border border-line bg-white"><div className="divide-y divide-line">{!result.ok ? <p role="alert" className="p-6 text-sm leading-6 text-red-900">Invoices unavailable. We could not verify this invoice page; this is not an empty list.</p> : result.invoices.length ? result.invoices.map(invoice => <Link key={invoice.id} href={`/admin/invoices/${invoice.id}`} className="grid gap-3 p-5 hover:bg-pale sm:grid-cols-[minmax(0,1fr)_auto_auto] sm:items-center"><div><p className="text-sm font-semibold">{invoice.invoice_number}</p><p className="mt-1 text-xs text-gray">{invoice.description || "Meridian project"}</p></div><StatusBadge status={invoice.status}/><p className="text-sm font-semibold sm:text-right">{financeAmountLabel(invoice.total_amount ?? invoice.amount, invoice.currency)}</p></Link>) : <p className="p-8 text-sm text-gray">No invoices were returned for this page.</p>}</div></section>{result.ok && <nav aria-label="Admin invoice pages" className="mt-5 flex items-center justify-between gap-3 text-sm">{page > 1 ? <Link href={pageHref(page - 1)} className="font-semibold text-accent">Previous</Link> : <span/>}<span>Page {page} · Up to 50 invoices</span>{result.hasMore && page < 10000 ? <Link href={pageHref(page + 1)} className="font-semibold text-accent">Next</Link> : <span/>}</nav>}</AdminShell>;
}
