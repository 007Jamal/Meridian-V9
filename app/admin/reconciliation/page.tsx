import Link from "next/link";
import AdminShell from "@/components/admin/AdminShell";
import ReconciliationInvestigationPreparation from "@/components/admin/ReconciliationInvestigationPreparation";
import { requireAdminAccessMany } from "@/lib/admin-core";
import { adminReconciliationRecord } from "@/lib/admin-reconciliation-policy";
import { financeDateLabel } from "@/lib/admin-finance-overview-policy";
import { operationsPage } from "@/lib/admin-operations-policy";

const pageSize = 25;

export default async function AdminReconciliationPage({ searchParams }: { searchParams: Promise<{ page?: string | string[] }> }) {
  const page = operationsPage((await searchParams).page);
  const access = await requireAdminAccessMany(["finance.view", "finance.manage"]);
  const canView = access.allowed.get("finance.view") === true;
  const canManage = access.allowed.get("finance.manage") === true;
  if (!canView) return <AdminShell title="Payment reconciliation"><section className="rounded-2xl border border-line bg-white p-6"><h1 className="font-serif text-3xl">Payment reconciliation</h1><p className="mt-3 text-sm text-gray">Finance view permission is required to review reconciliation records.</p></section></AdminShell>;

  const result = await access.supabase.from("payment_reconciliation_events").select("id,payment_id,reconciliation_status,created_at,resolved_at").order("created_at", { ascending: false }).order("id", { ascending: false }).range((page - 1) * pageSize, (page - 1) * pageSize + pageSize);
  let rows: ReturnType<typeof adminReconciliationRecord>[] = [];
  let unavailable = Boolean(result.error);
  if (!unavailable) {
    try { rows = (result.data ?? []).slice(0, pageSize).map(adminReconciliationRecord); }
    catch { unavailable = true; }
  }
  const hasMore = !unavailable && (result.data?.length ?? 0) > pageSize;
  const pageHref = (nextPage: number) => `/admin/reconciliation?page=${nextPage}`;

  return <AdminShell title="Payment reconciliation"><div className="space-y-6">
    <header><p className="text-xs font-semibold uppercase tracking-[0.14em] text-accent">Finance</p><h1 className="mt-2 font-serif text-4xl">Payment reconciliation</h1><p className="mt-3 max-w-3xl text-sm leading-7 text-gray">Review bounded reconciliation event records and their recorded resolution dates.</p><nav aria-label="Finance records" className="mt-4 flex flex-wrap gap-4 text-sm font-semibold text-accent"><Link href="/admin/payments">Payments</Link><Link href="/admin/refunds">Refunds</Link><Link href="/admin/referrals">Referral commissions</Link></nav></header>
    <section aria-label="Reconciliation readiness" className="rounded-2xl border border-amber-300 bg-amber-50 p-5"><h2 className="font-semibold">Provider settlement is not verified</h2><p className="mt-2 text-sm leading-7 text-gray">These rows are recorded reconciliation events only. Paystack signature verification, duplicate-event protection, exact amount matching, atomic settlement and resolution actions are not connected here. No payment or reconciliation mutation is available.</p></section>
    {unavailable ? <p role="alert" className="rounded-xl border border-red-200 bg-red-50 p-5 text-sm text-red-900">Reconciliation records could not be verified. Try again later; this is not an empty register.</p> : rows.length ? <section aria-label="Reconciliation records" className="divide-y divide-line overflow-hidden rounded-2xl border border-line bg-white">{rows.map(record => <article key={record.id} className="p-5"><div className="flex flex-wrap items-start justify-between gap-3"><div><h2 className="text-sm font-semibold">Reconciliation record</h2><p className="mt-2 break-all text-xs text-gray">Record {record.id}</p><p className="mt-1 break-all text-xs text-gray">Payment {record.paymentId ?? "not linked"}</p></div><p className="rounded-full border border-line px-3 py-1 text-xs font-semibold">{record.status}</p></div><dl className="mt-4 grid gap-4 text-xs sm:grid-cols-2"><div><dt className="text-gray">Recorded</dt><dd className="mt-1 font-semibold">{financeDateLabel(record.createdAt)}</dd></div><div><dt className="text-gray">Resolution date recorded</dt><dd className="mt-1 font-semibold">{financeDateLabel(record.resolvedAt)}</dd></div></dl><p className="mt-4 text-xs text-gray">Provider event IDs, notes, actor identities and amount comparisons are omitted. A recorded status does not prove a webhook or settlement was verified.</p></article>)}</section> : <section className="rounded-2xl border border-line bg-white p-6"><h2 className="font-serif text-2xl">No reconciliation records on this page</h2><p className="mt-2 text-sm text-gray">No rows were returned for this bounded page.</p></section>}
    {!unavailable && rows.length > 0 && (canManage ? <ReconciliationInvestigationPreparation records={rows.map(record => ({ id: record.id, paymentId: record.paymentId, status: record.status }))}/> : <p className="text-sm text-gray">Finance management permission is required to prepare an investigation plan.</p>)}
    {!unavailable && <nav aria-label="Reconciliation record pages" className="flex items-center justify-between gap-3 text-sm">{page > 1 ? <Link href={pageHref(page - 1)} className="font-semibold text-accent">Previous</Link> : <span/>}<span>Page {page} · Up to {pageSize} records</span>{hasMore ? <Link href={pageHref(page + 1)} className="font-semibold text-accent">Next</Link> : <span/>}</nav>}
  </div></AdminShell>;
}
