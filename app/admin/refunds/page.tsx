import Link from "next/link";
import AdminShell from "@/components/admin/AdminShell";
import { requireAdminAccess } from "@/lib/admin-core";
import { adminRefundRecord } from "@/lib/admin-refund-policy";
import { financeAmountLabel, financeDateLabel } from "@/lib/admin-finance-overview-policy";
import { operationsPage } from "@/lib/admin-operations-policy";

const pageSize = 25;

export default async function AdminRefundsPage({ searchParams }: { searchParams: Promise<{ page?: string | string[] }> }) {
  const page = operationsPage((await searchParams).page);
  const access = await requireAdminAccess("finance.view");
  if (!access.allowed) return <AdminShell title="Refunds"><section className="rounded-2xl border border-line bg-white p-6"><h1 className="font-serif text-3xl">Refund requests</h1><p className="mt-3 text-sm text-gray">Finance view permission is required to review refund records.</p></section></AdminShell>;

  const result = await access.supabase.from("refunds").select("id,payment_id,amount,currency,status,reason,created_at,approved_at,processed_at").order("created_at", { ascending: false }).order("id", { ascending: false }).range((page - 1) * pageSize, (page - 1) * pageSize + pageSize);
  let rows: ReturnType<typeof adminRefundRecord>[] = [];
  let unavailable = Boolean(result.error);
  if (!unavailable) {
    try { rows = (result.data ?? []).slice(0, pageSize).map(adminRefundRecord); }
    catch { unavailable = true; }
  }
  const hasMore = !unavailable && (result.data?.length ?? 0) > pageSize;
  const pageHref = (nextPage: number) => `/admin/refunds?page=${nextPage}`;

  return <AdminShell title="Refunds"><div className="space-y-6">
    <header><p className="text-xs font-semibold uppercase tracking-[0.14em] text-accent">Finance</p><h1 className="mt-2 font-serif text-4xl">Refund requests</h1><p className="mt-3 max-w-3xl text-sm leading-7 text-gray">Review bounded refund requests and their recorded status. A processed date or provider status here does not verify funds returned to the customer.</p></header>
    <section aria-label="Refund processing readiness" className="rounded-2xl border border-amber-300 bg-amber-50 p-5"><h2 className="font-semibold">Refund processing is not connected</h2><p className="mt-2 text-sm leading-7 text-gray">This register cannot approve, reject or execute refunds. Provider refund processing, replay protection, reconciliation, audit evidence and client notification are not verified here.</p></section>
    {unavailable ? <p role="alert" className="rounded-xl border border-red-200 bg-red-50 p-5 text-sm text-red-900">Refund records could not be verified. Try again later; this is not an empty queue.</p> : rows.length ? <section aria-label="Refund request records" className="divide-y divide-line overflow-hidden rounded-2xl border border-line bg-white">{rows.map(record => <article key={record.id} className="p-5"><div className="flex flex-wrap items-start justify-between gap-3"><div><h2 className="text-sm font-semibold">Refund request</h2><p className="mt-2 break-all text-xs text-gray">Request {record.id}</p><p className="mt-1 break-all text-xs text-gray">Related payment {record.paymentId}</p></div><p className="rounded-full border border-line px-3 py-1 text-xs font-semibold">{record.status}</p></div><dl className="mt-4 grid gap-4 sm:grid-cols-2"><div><dt className="text-xs text-gray">Requested amount</dt><dd className="mt-1 text-sm font-semibold">{financeAmountLabel(record.amount, record.currency)}</dd></div><div><dt className="text-xs text-gray">Request date recorded</dt><dd className="mt-1 text-sm font-semibold">{financeDateLabel(record.createdAt)}</dd></div><div><dt className="text-xs text-gray">Approval date recorded</dt><dd className="mt-1 text-sm font-semibold">{financeDateLabel(record.approvedAt)}</dd></div><div><dt className="text-xs text-gray">Processing date recorded</dt><dd className="mt-1 text-sm font-semibold">{financeDateLabel(record.processedAt)}</dd></div></dl><div className="mt-4 rounded-xl bg-pale p-4"><h3 className="text-xs font-semibold uppercase tracking-wide text-gray">Recorded reason</h3><p className="mt-2 whitespace-pre-wrap break-words text-sm leading-6">{record.reason}</p></div><p className="mt-4 text-xs text-gray">Provider references and internal reviewer identities are omitted. Recorded dates do not prove approval or payout.</p><Link href={`/admin/refunds/${record.id}`} className="mt-4 inline-flex text-sm font-semibold text-accent">Review request details</Link></article>)}</section> : <section className="rounded-2xl border border-line bg-white p-6"><h2 className="font-serif text-2xl">No refund requests on this page</h2><p className="mt-2 text-sm text-gray">No rows were returned for this bounded page.</p></section>}
    {!unavailable && <nav aria-label="Refund request pages" className="flex items-center justify-between gap-3 text-sm">{page > 1 ? <Link href={pageHref(page - 1)} className="font-semibold text-accent">Previous</Link> : <span/>}<span>Page {page} · Up to {pageSize} records</span>{hasMore ? <Link href={pageHref(page + 1)} className="font-semibold text-accent">Next</Link> : <span/>}</nav>}
  </div></AdminShell>;
}
