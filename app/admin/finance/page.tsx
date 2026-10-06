import AdminShell from '@/components/admin/AdminShell';
import { requireFinanceAccess } from '@/lib/admin-finance';

export default async function FinancePage() {
  const { supabase, allowed } = await requireFinanceAccess();
  if (!allowed) return <AdminShell title="Finance"><div className="rounded-2xl border border-line bg-white p-8"><h1 className="font-serif text-3xl">Finance</h1><p className="mt-2 text-sm text-gray">You do not have permission to view financial operations.</p></div></AdminShell>;
  const [payments, refunds, expenses, adjustments] = await Promise.all([
    supabase.from('payments').select('id,amount,currency,status,provider,provider_reference,paid_at,created_at').order('created_at',{ascending:false}).limit(50),
    supabase.from('refunds').select('id,amount,currency,status,reason,provider_reference,created_at').order('created_at',{ascending:false}).limit(50),
    supabase.from('expenses').select('id,amount,currency,status,category,description,incurred_at').order('created_at',{ascending:false}).limit(50),
    supabase.from('financial_adjustments').select('id,amount,currency,status,adjustment_type,reason,created_at').order('created_at',{ascending:false}).limit(50),
  ]);
  const money=(v:number|null,c:string)=>`${c ?? 'NGN'} ${Number(v??0).toLocaleString()}`;
  return <AdminShell title="Finance operations"><div className="space-y-7"><div><p className="text-xs font-semibold uppercase tracking-[0.16em] text-accent">Finance</p><h1 className="mt-2 font-serif text-4xl">Financial operations</h1><p className="mt-2 max-w-2xl text-sm leading-6 text-gray">Payments, refunds, expenses and adjustments. Paystack remains the payment processor when production credentials are configured.</p></div>
  <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">{[['Payments',payments.data?.length??0],['Refunds',refunds.data?.length??0],['Expenses',expenses.data?.length??0],['Adjustments',adjustments.data?.length??0]].map(([a,b])=><div key={a} className="rounded-2xl border border-line bg-white p-5"><p className="text-xs text-gray">{a}</p><p className="mt-2 text-3xl font-semibold text-navy">{b}</p></div>)}</section>
  <div className="grid gap-6 xl:grid-cols-2">{([
    ["Recent payments", payments.data ?? [], (x: any) => `${money(x.amount, x.currency)} · ${x.status}`],
    ["Refund queue", refunds.data ?? [], (x: any) => `${money(x.amount, x.currency)} · ${x.status}`],
    ["Expenses", expenses.data ?? [], (x: any) => `${money(x.amount, x.currency)} · ${x.category ?? "Expense"}`],
    ["Adjustments", adjustments.data ?? [], (x: any) => `${money(x.amount, x.currency)} · ${x.adjustment_type ?? "Adjustment"}`],
  ] as Array<[string, any[], (x: any) => string]>).map(([title, rows, label]) => <section key={title} className="rounded-2xl border border-line bg-white p-5"><h2 className="font-serif text-2xl">{title}</h2><div className="mt-4 space-y-2">{rows.slice(0,8).map((x:any)=><div key={x.id} className="flex items-center justify-between gap-4 rounded-xl border border-line px-4 py-3"><div><p className="text-sm font-semibold">{label(x)}</p><p className="text-xs text-gray">{new Date(x.created_at).toLocaleString()}</p></div><span className="text-xs font-semibold uppercase text-gray">{x.status}</span></div>)}{!rows.length&&<p className="text-sm text-gray">No records yet.</p>}</div></section>)}</div></div></AdminShell>;
}
