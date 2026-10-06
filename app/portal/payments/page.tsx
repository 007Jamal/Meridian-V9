import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import StatusBadge from "@/components/portal/StatusBadge";
import PaymentVerification from "@/components/portal/PaymentVerification";

export default async function PortalPaymentsPage({ searchParams }: { searchParams: Promise<{ reference?: string }> }) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return null;
  const params = await searchParams;
  let verification = null;
  if (params.reference) {
    const { data } = await supabase
      .from("payments")
      .select("id,status,invoice_id,provider_reference")
      .eq("provider_reference", params.reference)
      .maybeSingle();
    if (data) verification = data;
  }
  const { data: payments } = await supabase.from("payments").select("id, invoice_id, amount, currency, status, created_at, paid_at, invoices(invoice_number)").order("created_at", { ascending: false }).limit(50);
  return <div className="space-y-6">
    <div><p className="text-xs font-semibold uppercase tracking-[0.14em] text-accent">Payments</p><h1 className="mt-1 font-serif text-3xl text-navy">Payment history</h1><p className="mt-2 text-sm text-gray">Payments remain pending until Paystack confirmation reaches Meridian.</p></div>
    {verification ? <PaymentVerification paymentId={verification.id} initialStatus={verification.status} invoiceId={verification.invoice_id} /> : null}
    {params.reference && !verification ? <section className="rounded-2xl border border-line bg-white p-5"><p className="text-sm font-semibold text-navy">We are locating your payment</p><p className="mt-1 text-sm text-gray">The payment reference has not appeared in Meridian yet. Please wait a moment and refresh this page.</p></section> : null}
    <section className="overflow-hidden rounded-2xl border border-line bg-white">
      <div className="divide-y divide-line">{(payments ?? []).map((payment: any) => <div key={payment.id} className="flex flex-col gap-3 px-5 py-4 sm:flex-row sm:items-center sm:justify-between"><div><p className="text-sm font-semibold text-navy">{payment.invoices?.invoice_number || "Payment"}</p><p className="mt-1 text-xs text-gray">{new Intl.NumberFormat("en-NG", { style: "currency", currency: payment.currency || "NGN" }).format(Number(payment.amount))} · {new Date(payment.created_at).toLocaleString("en-GB")}</p></div><div className="flex items-center gap-3"><StatusBadge status={payment.status}/>{payment.invoice_id ? <Link href={`/portal/invoices/${payment.invoice_id}`} className="text-xs font-semibold text-accent hover:underline">View invoice</Link> : null}</div></div>)}{!(payments ?? []).length ? <div className="px-5 py-10 text-sm text-gray">No payments yet.</div> : null}</div>
    </section>
  </div>;
}
