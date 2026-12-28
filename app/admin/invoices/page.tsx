import Link from "next/link";
import { redirect } from "next/navigation";
import { getAdminInvoices, requireFinanceAccess } from "@/lib/admin-finance";
import StatusBadge from "@/components/portal/StatusBadge";
import AdminShell from "@/components/admin/AdminShell";
import CommercialNav from "@/components/admin/CommercialNav";

export default async function AdminInvoicesPage() {
  const { allowed } = await requireFinanceAccess();
  if (!allowed) redirect("/login?next=/admin/invoices");
  const invoices = await getAdminInvoices();
  return <AdminShell title="Invoices"><CommercialNav current="billing"/><p className="text-xs font-semibold uppercase tracking-[0.14em] text-accent">Finance</p><h1 className="mt-1 font-serif text-4xl">Invoices</h1><p className="mt-2 text-sm text-gray">Official Meridian invoices and payment records.</p><section className="mt-8 overflow-hidden rounded-2xl border border-line bg-white"><div className="divide-y divide-line">{invoices.length ? invoices.map((invoice) => <Link key={invoice.id} href={`/admin/invoices/${invoice.id}`} className="grid gap-3 p-5 hover:bg-pale sm:grid-cols-[minmax(0,1fr)_auto_auto] sm:items-center"><div><p className="text-sm font-semibold">{invoice.invoice_number}</p><p className="mt-1 text-xs text-gray">{invoice.description || "Meridian project"}</p></div><StatusBadge status={invoice.status}/><p className="text-sm font-semibold sm:text-right">{new Intl.NumberFormat("en-NG", { style: "currency", currency: invoice.currency || "NGN" }).format(Number(invoice.total_amount ?? invoice.amount ?? 0))}</p></Link>) : <div className="p-8 text-sm text-gray">No invoices yet.</div>}</div></section></AdminShell>;
}
