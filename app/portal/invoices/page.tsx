import Link from "next/link";
import { getPortalInvoices } from "@/lib/portal-data";
import StatusBadge from "@/components/portal/StatusBadge";

function money(amount: number | null, currency: string | null) {
  if (amount == null) return "Amount unavailable";
  return new Intl.NumberFormat("en-NG", { style: "currency", currency: currency || "NGN", maximumFractionDigits: 2 }).format(Number(amount));
}

export default async function InvoicesPage() {
  const invoices = await getPortalInvoices();
  return <div className="space-y-7">
    <section>
      <p className="text-xs font-semibold uppercase tracking-[0.14em] text-accent">Finance</p>
      <h1 className="mt-1 font-serif text-4xl text-navy">Invoices</h1>
      <p className="mt-2 max-w-xl text-sm leading-6 text-gray">Your Meridian invoices, payment status and issued documents in one place.</p>
    </section>
    <section className="overflow-hidden rounded-2xl border border-line bg-white">
      {invoices.length ? <div className="divide-y divide-line">{invoices.map((invoice) => <article key={invoice.id} className="grid gap-4 p-4 sm:grid-cols-[minmax(0,1fr)_auto_auto_auto] sm:items-center sm:p-5">
        <div className="min-w-0">
          <p className="text-sm font-semibold text-navy">{invoice.invoice_number || "Invoice"}</p>
          <p className="mt-1 truncate text-xs text-gray">{invoice.description || "Meridian project invoice"}</p>
          {invoice.due_date ? <p className="mt-2 text-[11px] text-gray">Due {new Intl.DateTimeFormat("en", { month: "short", day: "numeric", year: "numeric" }).format(new Date(`${invoice.due_date}T00:00:00`))}</p> : null}
        </div>
        <StatusBadge status={invoice.status}/>
        <p className="text-sm font-semibold text-navy sm:text-right">{money(invoice.total_amount ?? invoice.amount, invoice.currency)}</p>
        <Link href={`/portal/invoices/${invoice.id}`} className="inline-flex min-h-9 items-center justify-center rounded-lg bg-navy px-3 text-[11px] font-semibold text-white hover:opacity-90">View</Link>
      </article>)}</div> : <div className="p-8"><h2 className="font-serif text-2xl text-navy">No invoices yet.</h2><p className="mt-2 max-w-lg text-sm leading-6 text-gray">Invoices issued to your Meridian account will appear here.</p></div>}
    </section>
  </div>;
}
