import Link from "next/link";
import AdminShell from "@/components/admin/AdminShell";
import { requireFinanceAccess } from "@/lib/admin-finance";
import { financeAmountLabel, financeDateLabel } from "@/lib/admin-finance-overview-policy";

type FinanceRow = { id: string; amount: unknown; currency: unknown; status?: unknown; category?: unknown; adjustment_type?: unknown; created_at?: unknown };
type FinanceGroup = { title: string; rows: FinanceRow[]; unavailable: boolean };

export default async function FinancePage() {
  const { supabase, allowed } = await requireFinanceAccess();
  if (!allowed) return <AdminShell title="Finance"><div className="rounded-2xl border border-line bg-white p-8"><h1 className="font-serif text-3xl">Finance</h1><p className="mt-2 text-sm text-gray">You do not have permission to view financial operations.</p></div></AdminShell>;
  const [payments, refunds, expenses, adjustments] = await Promise.all([
    supabase.from("payments").select("id,amount,currency,status,provider,provider_reference,paid_at,created_at").order("created_at", { ascending: false }).limit(50),
    supabase.from("refunds").select("id,amount,currency,status,reason,provider_reference,created_at").order("created_at", { ascending: false }).limit(50),
    supabase.from("expenses").select("id,amount,currency,status,category,description,incurred_at,created_at").order("created_at", { ascending: false }).limit(50),
    supabase.from("financial_adjustments").select("id,amount,currency,status,adjustment_type,reason,created_at").order("created_at", { ascending: false }).limit(50),
  ]);
  const groups: FinanceGroup[] = [
    { title: "Recent payments", rows: (payments.data ?? []) as FinanceRow[], unavailable: Boolean(payments.error) },
    { title: "Refund queue", rows: (refunds.data ?? []) as FinanceRow[], unavailable: Boolean(refunds.error) },
    { title: "Expenses", rows: (expenses.data ?? []) as FinanceRow[], unavailable: Boolean(expenses.error) },
    { title: "Adjustments", rows: (adjustments.data ?? []) as FinanceRow[], unavailable: Boolean(adjustments.error) },
  ];
  return <AdminShell title="Finance operations"><div className="space-y-7">
    <div><p className="text-xs font-semibold uppercase tracking-[0.16em] text-accent">Finance</p><h1 className="mt-2 font-serif text-4xl">Financial operations</h1><p className="mt-2 max-w-2xl text-sm leading-6 text-gray">Payments, refunds, expenses, adjustments and tax records. Checkout and provider settlement are not connected in this build. These recorded statuses are not settlement or reconciliation evidence.</p><nav aria-label="Finance registers" className="mt-5 flex flex-wrap gap-3 text-sm font-semibold text-accent"><Link href="/admin/payments">Payment records</Link><Link href="/admin/reconciliation">Payment reconciliation</Link><Link href="/admin/refunds">Refund requests</Link><Link href="/admin/expenses">Expense records</Link><Link href="/admin/adjustments">Financial adjustments</Link><Link href="/admin/tax">Tax records</Link></nav></div>
    <section aria-label="Recent record availability" className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">{groups.map(group => <div key={group.title} className="rounded-2xl border border-line bg-white p-5"><p className="text-xs text-gray">{group.title} loaded</p><p className="mt-2 text-3xl font-semibold text-navy">{group.unavailable ? "Unavailable" : group.rows.length}</p><p className="mt-1 text-xs text-gray">Latest records returned, up to 50</p></div>)}</section>
    <div className="grid gap-6 xl:grid-cols-2">{groups.map(group => <section key={group.title} className="rounded-2xl border border-line bg-white p-5"><h2 className="font-serif text-2xl">{group.title}</h2>{group.unavailable ? <p role="alert" className="mt-4 rounded-xl border border-red-200 bg-red-50 p-4 text-sm leading-6 text-red-900">{group.title} unavailable. We could not verify these records; this is not an empty queue.</p> : group.rows.length ? <div className="mt-4 space-y-2">{group.rows.slice(0, 8).map(row => <article key={row.id} className="flex items-center justify-between gap-4 rounded-xl border border-line px-4 py-3"><div className="min-w-0"><p className="break-words text-sm font-semibold">{financeAmountLabel(row.amount, row.currency)} · {String(row.status ?? "Status not recorded")}</p><p className="mt-1 text-xs text-gray">{financeDateLabel(row.created_at)}{row.category ? ` · ${String(row.category)}` : ""}{row.adjustment_type ? ` · ${String(row.adjustment_type)}` : ""}</p></div><span className="shrink-0 text-xs font-semibold uppercase text-gray">{String(row.status ?? "Not recorded")}</span></article>)}</div> : <p className="mt-4 text-sm text-gray">No records were returned for this section.</p>}</section>)}</div>
  </div></AdminShell>;
}
