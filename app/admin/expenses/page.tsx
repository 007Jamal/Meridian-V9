import Link from "next/link";
import AdminShell from "@/components/admin/AdminShell";
import { requireAdminAccess } from "@/lib/admin-core";
import { adminExpenseRecord } from "@/lib/admin-ledger-policy";
import { financeAmountLabel, financeDateLabel } from "@/lib/admin-finance-overview-policy";
import { operationsPage } from "@/lib/admin-operations-policy";

const pageSize = 25;

export default async function AdminExpensesPage({ searchParams }: { searchParams: Promise<{ page?: string | string[] }> }) {
  const page = operationsPage((await searchParams).page);
  const access = await requireAdminAccess("finance.view");
  if (!access.allowed) return <AdminShell title="Expenses"><section className="rounded-2xl border border-line bg-white p-6"><h1 className="font-serif text-3xl">Expenses</h1><p className="mt-3 text-sm text-gray">Finance view permission is required to review expense records.</p></section></AdminShell>;

  const result = await access.supabase.from("expenses").select("id,category,description,amount,currency,incurred_at,status,created_at,approved_at,department_id,project_id,document_id").order("created_at", { ascending: false }).order("id", { ascending: false }).range((page - 1) * pageSize, (page - 1) * pageSize + pageSize);
  let rows: ReturnType<typeof adminExpenseRecord>[] = [];
  let unavailable = Boolean(result.error);
  if (!unavailable) {
    try { rows = (result.data ?? []).slice(0, pageSize).map(adminExpenseRecord); }
    catch { unavailable = true; }
  }
  const hasMore = !unavailable && (result.data?.length ?? 0) > pageSize;
  const pageHref = (nextPage: number) => `/admin/expenses?page=${nextPage}`;

  return <AdminShell title="Expenses"><div className="space-y-6">
    <header><p className="text-xs font-semibold uppercase tracking-[0.14em] text-accent">Finance</p><h1 className="mt-2 font-serif text-4xl">Expense records</h1><p className="mt-3 max-w-3xl text-sm leading-7 text-gray">Review bounded expense entries, their recorded category and dates, and exact amounts where the source value supports it.</p></header>
    <section aria-label="Expense review readiness" className="rounded-2xl border border-amber-300 bg-amber-50 p-5"><h2 className="font-semibold">Expense submission and approval are not connected here</h2><p className="mt-2 text-sm leading-7 text-gray">This register is read-only. It does not approve expenses, verify supporting documents, or change financial records.</p></section>
    {unavailable ? <p role="alert" className="rounded-xl border border-red-200 bg-red-50 p-5 text-sm text-red-900">Expense records could not be verified. Try again later; this is not an empty register.</p> : rows.length ? <section aria-label="Expense records" className="divide-y divide-line overflow-hidden rounded-2xl border border-line bg-white">{rows.map(record => <article key={record.id} className="p-5"><div className="flex flex-wrap items-start justify-between gap-3"><div className="min-w-0"><h2 className="font-semibold">{record.category}</h2><p className="mt-2 break-words text-sm text-gray">{record.description}</p><p className="mt-2 break-all text-xs text-gray">Record {record.id}</p></div><p className="rounded-full border border-line px-3 py-1 text-xs font-semibold">{record.status}</p></div><dl className="mt-4 grid gap-4 text-xs sm:grid-cols-3"><div><dt className="text-gray">Recorded amount</dt><dd className="mt-1 font-semibold">{financeAmountLabel(record.amount, record.currency)}</dd></div><div><dt className="text-gray">Date incurred</dt><dd className="mt-1 font-semibold">{financeDateLabel(record.incurredAt)}</dd></div><div><dt className="text-gray">Approval date recorded</dt><dd className="mt-1 font-semibold">{financeDateLabel(record.approvedAt)}</dd></div></dl><p className="mt-4 text-xs text-gray">Submitted and approved-by identities are omitted. A recorded approval date is not approval evidence.</p></article>)}</section> : <section className="rounded-2xl border border-line bg-white p-6"><h2 className="font-serif text-2xl">No expense records on this page</h2><p className="mt-2 text-sm text-gray">No rows were returned for this bounded page.</p></section>}
    <nav aria-label="Expense record pages" className="flex items-center justify-between gap-3 text-sm">{!unavailable && page > 1 ? <Link href={pageHref(page - 1)} className="font-semibold text-accent">Previous</Link> : <span/>}<span>Page {page} · Up to {pageSize} records</span>{!unavailable && hasMore ? <Link href={pageHref(page + 1)} className="font-semibold text-accent">Next</Link> : <span/>}</nav>
  </div></AdminShell>;
}
