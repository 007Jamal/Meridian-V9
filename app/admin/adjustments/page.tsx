import Link from "next/link";
import AdminShell from "@/components/admin/AdminShell";
import { requireAdminAccess } from "@/lib/admin-core";
import { adminAdjustmentRecord } from "@/lib/admin-ledger-policy";
import { financeAmountLabel, financeDateLabel } from "@/lib/admin-finance-overview-policy";
import { operationsPage } from "@/lib/admin-operations-policy";

const pageSize = 25;

export default async function AdminAdjustmentsPage({ searchParams }: { searchParams: Promise<{ page?: string | string[] }> }) {
  const page = operationsPage((await searchParams).page);
  const access = await requireAdminAccess("finance.view");
  if (!access.allowed) return <AdminShell title="Adjustments"><section className="rounded-2xl border border-line bg-white p-6"><h1 className="font-serif text-3xl">Financial adjustments</h1><p className="mt-3 text-sm text-gray">Finance view permission is required to review adjustment records.</p></section></AdminShell>;

  const result = await access.supabase.from("financial_adjustments").select("id,adjustment_type,amount,currency,reason,status,created_at,approved_at,invoice_id,project_id").order("created_at", { ascending: false }).order("id", { ascending: false }).range((page - 1) * pageSize, (page - 1) * pageSize + pageSize);
  let rows: ReturnType<typeof adminAdjustmentRecord>[] = [];
  let unavailable = Boolean(result.error);
  if (!unavailable) {
    try { rows = (result.data ?? []).slice(0, pageSize).map(adminAdjustmentRecord); }
    catch { unavailable = true; }
  }
  const hasMore = !unavailable && (result.data?.length ?? 0) > pageSize;
  const pageHref = (nextPage: number) => `/admin/adjustments?page=${nextPage}`;

  return <AdminShell title="Adjustments"><div className="space-y-6">
    <header><p className="text-xs font-semibold uppercase tracking-[0.14em] text-accent">Finance</p><h1 className="mt-2 font-serif text-4xl">Financial adjustments</h1><p className="mt-3 max-w-3xl text-sm leading-7 text-gray">Review recorded adjustment type, amount, reason and linked invoice or project context.</p></header>
    <section aria-label="Adjustment review readiness" className="rounded-2xl border border-amber-300 bg-amber-50 p-5"><h2 className="font-semibold">Adjustment approval and posting are not connected here</h2><p className="mt-2 text-sm leading-7 text-gray">This register is read-only. It does not approve, post, reverse or reconcile financial adjustments.</p></section>
    {unavailable ? <p role="alert" className="rounded-xl border border-red-200 bg-red-50 p-5 text-sm text-red-900">Adjustment records could not be verified. Try again later; this is not an empty register.</p> : rows.length ? <section aria-label="Financial adjustment records" className="divide-y divide-line overflow-hidden rounded-2xl border border-line bg-white">{rows.map(record => <article key={record.id} className="p-5"><div className="flex flex-wrap items-start justify-between gap-3"><div className="min-w-0"><h2 className="font-semibold">{record.type}</h2><p className="mt-2 break-words text-sm text-gray">{record.reason}</p><p className="mt-2 break-all text-xs text-gray">Record {record.id}</p></div><p className="rounded-full border border-line px-3 py-1 text-xs font-semibold">{record.status}</p></div><dl className="mt-4 grid gap-4 sm:grid-cols-3"><div><dt className="text-xs text-gray">Recorded amount</dt><dd className="mt-1 text-sm font-semibold">{financeAmountLabel(record.amount, record.currency)}</dd></div><div><dt className="text-xs text-gray">Created</dt><dd className="mt-1 text-sm font-semibold">{financeDateLabel(record.createdAt)}</dd></div><div><dt className="text-xs text-gray">Approval date recorded</dt><dd className="mt-1 text-sm font-semibold">{financeDateLabel(record.approvedAt)}</dd></div></dl><div className="mt-4 flex flex-wrap gap-4 text-xs">{record.invoiceId ? <p className="break-all text-gray">Invoice {record.invoiceId}</p> : null}{record.projectId ? <p className="break-all text-gray">Project {record.projectId}</p> : null}{!record.invoiceId && !record.projectId ? <p className="text-gray">No invoice or project link recorded</p> : null}</div><p className="mt-4 text-xs text-gray">Requester and approver identities are omitted. A recorded approval date is not approval evidence.</p></article>)}</section> : <section className="rounded-2xl border border-line bg-white p-6"><h2 className="font-serif text-2xl">No adjustment records on this page</h2><p className="mt-2 text-sm text-gray">No rows were returned for this bounded page.</p></section>}
    <nav aria-label="Adjustment record pages" className="flex items-center justify-between gap-3 text-sm">{!unavailable && page > 1 ? <Link href={pageHref(page - 1)} className="font-semibold text-accent">Previous</Link> : <span/>}<span>Page {page} · Up to {pageSize} records</span>{!unavailable && hasMore ? <Link href={pageHref(page + 1)} className="font-semibold text-accent">Next</Link> : <span/>}</nav>
  </div></AdminShell>;
}
