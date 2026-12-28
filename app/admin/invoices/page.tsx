import Link from "next/link";
import { redirect } from "next/navigation";
import { getAdminInvoices } from "@/lib/admin-finance";
import { financeAmountLabel } from "@/lib/admin-finance-overview-policy";
import StatusBadge from "@/components/portal/StatusBadge";
import AdminShell from "@/components/admin/AdminShell";
import CommercialNav from "@/components/admin/CommercialNav";

export default async function AdminInvoicesPage() {
  const result = await getAdminInvoices();
  if (!result.ok && result.status === 403) redirect("/login?next=/admin/invoices");
  return <AdminShell title="Invoices"><CommercialNav current="billing"/><p className="text-xs font-semibold uppercase tracking-[0.14em] text-accent">Finance</p><h1 className="mt-1 font-serif text-4xl">Invoices</h1><p className="mt-2 text-sm text-gray">Official Meridian invoices and payment records. Showing up to 50 recent records.</p><section aria-label="Invoice records" className="mt-8 overflow-hidden rounded-2xl border border-line bg-white"><div className="divide-y divide-line">{!result.ok ? <p role="alert" className="p-6 text-sm leading-6 text-red-900">Invoices unavailable. We could not verify the invoice list; this is not an empty list.</p> : result.invoices.length ? result.invoices.map(invoice => <Link key={invoice.id} href={`/admin/invoices/${invoice.id}`} className="grid gap-3 p-5 hover:bg-pale sm:grid-cols-[minmax(0,1fr)_auto_auto] sm:items-center"><div><p className="text-sm font-semibold">{invoice.invoice_number}</p><p className="mt-1 text-xs text-gray">{invoice.description || "Meridian project"}</p></div><StatusBadge status={invoice.status}/><p className="text-sm font-semibold sm:text-right">{financeAmountLabel(invoice.total_amount ?? invoice.amount, invoice.currency)}</p></Link>) : <p className="p-8 text-sm text-gray">No invoices were returned for this view.</p>}</div></section></AdminShell>;
}
