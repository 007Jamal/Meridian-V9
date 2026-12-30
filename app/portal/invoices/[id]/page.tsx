import Link from "next/link";
import { notFound } from "next/navigation";
import { getPortalInvoice } from "@/lib/portal-data";
import StatusBadge from "@/components/portal/StatusBadge";
import DocumentOpenButton from "@/components/portal/DocumentOpenButton";
import PayInvoiceButton from "@/components/portal/PayInvoiceButton";
import { isUuid } from "@/lib/client-commercial-policy";
import { formatInvoiceMoney as money, invoiceAmountIsPositive } from "@/lib/client-invoice-policy";

export default async function InvoiceDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!isUuid(id)) notFound();
  const result = await getPortalInvoice(id);
  if (!result.ok) {
    if (result.status === 404) notFound();
    return <section className="rounded-2xl border border-line bg-white p-6"><h1 className="font-serif text-3xl">Invoice unavailable</h1><p role="alert" className="mt-3 text-sm text-gray">We could not load the complete billing details. Please try again later or contact Meridian.</p><Link href="/portal/invoices" className="mt-5 inline-block text-sm font-semibold text-accent">Back to invoices</Link></section>;
  }
  const { invoice, items, payments, receipts, project, milestones, paid_total, balance_due } = result.data;
  const total = invoice.total_amount ?? invoice.amount;
  const hasPaid = invoiceAmountIsPositive(paid_total);
  const hasBalanceDue = invoiceAmountIsPositive(balance_due);

  return <div className="space-y-6">
    <Link href="/portal/invoices" className="text-xs font-semibold text-accent hover:underline">Back to invoices</Link>
    <section className="rounded-2xl border border-line bg-white p-5 sm:p-7">
      <div className="flex flex-col gap-5 sm:flex-row sm:items-start sm:justify-between">
        <div><p className="text-xs font-semibold uppercase tracking-[0.14em] text-accent">Invoice</p><h1 className="mt-1 font-serif text-3xl text-navy">{invoice.invoice_number}</h1><p className="mt-2 text-sm text-gray">{project?.title || invoice.description || "Meridian Solutions"}</p></div>
        <div className="flex items-center gap-2"><StatusBadge status={invoice.status}/>{invoice.document_id ? <DocumentOpenButton documentId={invoice.document_id} download/> : null}</div>
      </div>
      {hasBalanceDue && ["issued", "partially_paid", "overdue", "pending"].includes(String(invoice.status).toLowerCase()) ? <div className="mt-6 rounded-2xl border border-line bg-pale p-4">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div><p className="text-sm font-semibold text-navy">Balance due</p><p className="mt-1 text-xs text-gray">Returning from a payment page does not confirm payment. Meridian will update this balance after settlement is verified.</p></div>
          {invoice.payment_mode !== "milestone" ? <PayInvoiceButton amount={balance_due} currency={invoice.currency} itemLabel={`Invoice ${invoice.invoice_number} balance`} /> : null}
        </div>
        {invoice.payment_mode === "milestone" ? <div className="mt-4 grid gap-3">{milestones.map(milestone => { const amount = milestone.payment_amount; if (!amount || !/^(0|[1-9]\d{0,29})(\.\d{1,12})?$/.test(amount) || !/[1-9]/.test(amount.replace(".","")) || milestone.payment_status.trim().toLowerCase()==="paid") return null; return <div key={milestone.id} className="flex flex-col gap-3 rounded-xl border border-line bg-white p-4 sm:flex-row sm:items-center sm:justify-between"><div><p className="text-sm font-semibold text-navy">{milestone.title}</p><p className="mt-1 text-xs text-gray">{money(amount, invoice.currency)} due{milestone.payment_due_date ? ` by ${new Date(`${milestone.payment_due_date}T00:00:00`).toLocaleDateString("en-GB")}` : ""}</p></div><PayInvoiceButton amount={amount} currency={invoice.currency} itemLabel={`${invoice.invoice_number} · ${milestone.title}`} /></div>; })}</div> : null}
      </div> : null}

      <div className="mt-7 grid gap-5 border-t border-line pt-6 sm:grid-cols-3">
        <div><p className="text-[11px] font-semibold uppercase tracking-wide text-gray">Billed to</p><p className="mt-1 text-sm font-semibold text-navy">{invoice.billing_name}</p>{invoice.billing_email ? <p className="mt-1 text-xs text-gray">{invoice.billing_email}</p> : null}{invoice.billing_address ? <p className="mt-1 text-xs text-gray">{invoice.billing_address}</p> : null}</div>
        <div><p className="text-[11px] font-semibold uppercase tracking-wide text-gray">Payment</p><p className="mt-1 text-sm font-semibold text-navy">{invoice.payment_mode === "milestone" ? "By milestone" : "Full payment"}</p>{invoice.due_date ? <p className="mt-1 text-xs text-gray">Due {new Date(`${invoice.due_date}T00:00:00`).toLocaleDateString("en-GB")}</p> : null}</div>
        <div><p className="text-[11px] font-semibold uppercase tracking-wide text-gray">Balance</p><p className="mt-1 text-sm font-semibold text-navy">{money(balance_due, invoice.currency)}</p>{hasPaid ? <p className="mt-1 text-xs text-gray">{money(paid_total, invoice.currency)} received</p> : null}</div>
      </div>
    </section>

    <section className="overflow-hidden rounded-2xl border border-line bg-white">
      <div className="border-b border-line px-5 py-4"><h2 className="font-serif text-2xl text-navy">Invoice items</h2></div>
      <div className="divide-y divide-line">{items.length ? items.map((item) => <div key={item.id} className="grid gap-2 px-5 py-4 sm:grid-cols-[minmax(0,1fr)_80px_120px_120px] sm:items-center"><div className="text-sm text-navy">{item.description}</div><div className="text-xs text-gray">Qty {item.quantity}</div><div className="text-sm text-gray sm:text-right">{money(item.unit_price, invoice.currency)}</div><div className="text-sm font-semibold text-navy sm:text-right">{money(item.line_total, invoice.currency)}</div></div>) : <div className="px-5 py-7 text-sm text-gray">No line items were added to this invoice.</div>}</div>
      <div className="border-t border-line px-5 py-5 sm:ml-auto sm:w-80"><div className="flex justify-between text-sm text-gray"><span>Subtotal</span><span>{money(invoice.subtotal ?? invoice.amount, invoice.currency)}</span></div>{invoiceAmountIsPositive(invoice.discount_amount) ? <div className="mt-2 flex justify-between text-sm text-gray"><span>Discount</span><span>-{money(invoice.discount_amount, invoice.currency)}</span></div> : null}{invoiceAmountIsPositive(invoice.tax_amount) ? <div className="mt-2 flex justify-between text-sm text-gray"><span>Tax</span><span>{money(invoice.tax_amount, invoice.currency)}</span></div> : null}<div className="mt-4 flex justify-between border-t border-line pt-4 text-sm font-bold text-navy"><span>Total</span><span>{money(total, invoice.currency)}</span></div></div>
    </section>

    <section className="grid gap-6 lg:grid-cols-2">
      <div className="rounded-2xl border border-line bg-white p-5"><h2 className="font-serif text-2xl text-navy">Payments</h2>{payments.length ? <div className="mt-4 divide-y divide-line">{payments.map((payment) => <div key={payment.id} className="flex items-center justify-between gap-4 py-3"><div><p className="text-sm font-semibold text-navy">{money(payment.amount, payment.currency)}</p><p className="mt-1 text-[11px] text-gray">{payment.status}{payment.paid_at ? ` · ${new Date(payment.paid_at).toLocaleDateString("en-GB")}` : ""}</p></div><StatusBadge status={payment.status}/></div>)}</div> : <p className="mt-3 text-sm text-gray">No payments recorded yet.</p>}</div>
      <div className="rounded-2xl border border-line bg-white p-5"><h2 className="font-serif text-2xl text-navy">Receipts</h2>{receipts.length ? <div className="mt-4 divide-y divide-line">{receipts.map((receipt) => <div key={receipt.id} className="flex items-center justify-between gap-4 py-3"><div><p className="text-sm font-semibold text-navy">{receipt.receipt_number}</p><p className="mt-1 text-[11px] text-gray">{money(receipt.amount, receipt.currency)} · {new Date(receipt.issued_at).toLocaleDateString("en-GB")}</p></div>{receipt.document_id ? <DocumentOpenButton documentId={receipt.document_id} download/> : null}</div>)}</div> : <p className="mt-3 text-sm text-gray">A receipt appears here after a payment is successfully settled.</p>}</div>
    </section>

    {invoice.notes ? <section className="rounded-2xl border border-line bg-pale p-5"><p className="text-xs font-semibold uppercase tracking-[0.14em] text-accent">Note</p><p className="mt-2 text-sm leading-6 text-navy">{invoice.notes}</p></section> : null}
  </div>;
}
