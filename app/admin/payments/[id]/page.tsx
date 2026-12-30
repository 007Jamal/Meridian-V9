import Link from "next/link";
import { notFound } from "next/navigation";
import AdminShell from "@/components/admin/AdminShell";
import { requireAdminAccess } from "@/lib/admin-core";
import { adminPaymentRecord } from "@/lib/admin-payment-policy";
import { financeAmountLabel, financeDateLabel } from "@/lib/admin-finance-overview-policy";
import { isUuid } from "@/lib/client-commercial-policy";

export default async function AdminPaymentDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const access = await requireAdminAccess("finance.view");
  if (!access.allowed) return <AdminShell title="Payment record"><section className="rounded-2xl border border-line bg-white p-6"><h1 className="font-serif text-3xl">Payment record</h1><p className="mt-3 text-sm text-gray">Finance view permission is required to review payment records.</p></section></AdminShell>;

  const { id } = await params;
  if (!isUuid(id)) notFound();
  const result = await access.supabase.from("payments").select("id,invoice_id,milestone_id,amount,currency,provider,status,created_at,paid_at").eq("id", id).limit(1);
  if (result.error) return <AdminShell title="Payment record"><div className="space-y-5"><Link href="/admin/payments" className="text-sm font-semibold text-accent">Back to payments</Link><section role="alert" className="rounded-2xl border border-red-200 bg-white p-6"><h1 className="font-serif text-3xl">Payment record unavailable</h1><p className="mt-3 text-sm leading-6 text-red-900">We could not verify this payment record. Try again later; this is not proof that no payment record exists.</p></section></div></AdminShell>;
  const row = result.data?.[0];
  if (!row) notFound();
  let payment: ReturnType<typeof adminPaymentRecord>;
  try { payment = adminPaymentRecord(row); }
  catch { return <AdminShell title="Payment record"><div className="space-y-5"><Link href="/admin/payments" className="text-sm font-semibold text-accent">Back to payments</Link><section role="alert" className="rounded-2xl border border-red-200 bg-white p-6"><h1 className="font-serif text-3xl">Payment record unavailable</h1><p className="mt-3 text-sm leading-6 text-red-900">The returned payment data did not pass review checks.</p></section></div></AdminShell>; }

  return <AdminShell title="Payment record"><div className="space-y-6">
    <Link href="/admin/payments" className="text-sm font-semibold text-accent">Back to payments</Link>
    <header><p className="text-xs font-semibold uppercase tracking-[0.14em] text-accent">Finance · Recorded payment</p><h1 className="mt-2 font-serif text-4xl">Payment record</h1><p className="mt-2 break-all text-sm text-gray">{payment.id}</p></header>
    <section className="rounded-2xl border border-line bg-white p-5 sm:p-7"><h2 className="font-serif text-2xl">Recorded payment details</h2><dl className="mt-5 grid gap-5 text-sm sm:grid-cols-2"><div><dt className="text-xs font-semibold uppercase tracking-wide text-gray">Recorded amount</dt><dd className="mt-1 font-semibold">{financeAmountLabel(payment.amount, payment.currency)}</dd></div><div><dt className="text-xs font-semibold uppercase tracking-wide text-gray">Recorded status</dt><dd className="mt-1 font-semibold">{payment.status}</dd></div><div><dt className="text-xs font-semibold uppercase tracking-wide text-gray">Provider label</dt><dd className="mt-1 font-semibold">{payment.provider}</dd></div><div><dt className="text-xs font-semibold uppercase tracking-wide text-gray">Created</dt><dd className="mt-1 font-semibold">{financeDateLabel(payment.createdAt)}</dd></div><div><dt className="text-xs font-semibold uppercase tracking-wide text-gray">Paid date recorded</dt><dd className="mt-1 font-semibold">{financeDateLabel(payment.paidAt)}</dd></div><div><dt className="text-xs font-semibold uppercase tracking-wide text-gray">Linked record</dt><dd className="mt-1 font-semibold">{payment.invoiceId ? <Link href={`/admin/invoices/${payment.invoiceId}`} className="break-all text-accent">Invoice {payment.invoiceId}</Link> : payment.milestoneId ? <>Milestone {payment.milestoneId}</> : "No invoice or milestone link recorded"}</dd></div></dl></section>
    <p className="rounded-2xl border border-amber-300 bg-amber-50 p-5 text-sm leading-7">This screen shows recorded application fields only. The status and paid date do not prove Paystack settlement, webhook verification, a reconciled transfer or an issued receipt. Provider references and raw metadata are intentionally omitted. No payment or invoice state can be changed here.</p>
  </div></AdminShell>;
}
