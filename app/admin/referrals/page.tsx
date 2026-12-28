import Link from "next/link";
import AdminShell from "@/components/admin/AdminShell";
import { requireAdminAccess } from "@/lib/admin-core";
import { adminReferralRecord } from "@/lib/admin-referral-policy";
import { operationsPage } from "@/lib/admin-operations-policy";
import { workspaceDate } from "@/lib/admin-structure-data";

const pageSize = 25;

export default async function AdminReferralsPage({ searchParams }: { searchParams: Promise<{ page?: string | string[] }> }) {
  const page = operationsPage((await searchParams).page);
  const access = await requireAdminAccess("finance.view");
  if (!access.allowed) return <AdminShell title="Referral commissions"><section className="rounded-2xl border border-line bg-white p-6"><h1 className="font-serif text-3xl">Referral commissions</h1><p className="mt-3 text-sm text-gray">Finance view permission is required to review commission records.</p></section></AdminShell>;

  const result = await access.supabase.from("referral_commissions").select("id,referrer_id,status,created_at,paid_at").order("created_at", { ascending: false }).order("id", { ascending: false }).range((page - 1) * pageSize, (page - 1) * pageSize + pageSize);
  let rows: ReturnType<typeof adminReferralRecord>[] = [];
  let unavailable = Boolean(result.error);
  if (!unavailable) {
    try { rows = (result.data ?? []).slice(0, pageSize).map(adminReferralRecord); }
    catch { unavailable = true; }
  }
  const hasMore = !unavailable && (result.data?.length ?? 0) > pageSize;
  const pageHref = (nextPage: number) => `/admin/referrals?page=${nextPage}`;

  return <AdminShell title="Referral commissions"><div className="space-y-6">
    <header><p className="text-xs font-semibold uppercase tracking-[0.14em] text-accent">Finance</p><h1 className="mt-2 font-serif text-4xl">Referral commissions</h1><p className="mt-3 max-w-3xl text-sm leading-7 text-gray">Review the status and dates recorded for referral commission rows. This register does not verify eligibility or confirm a payout.</p><Link href="/admin/referrals/program" className="mt-4 inline-flex rounded-xl border border-line bg-white px-4 py-3 text-sm font-semibold text-accent">Prepare referral program terms</Link></header>
    <section className="rounded-2xl border border-amber-300 bg-amber-50 p-5"><h2 className="font-semibold">Referral rules are not verified</h2><p className="mt-2 text-sm leading-7 text-gray">The available record has no verified currency or referral attribution/eligibility rules. Commission amounts are omitted, and registration, calculation and payout controls are unavailable.</p></section>
    {unavailable ? <p role="alert" className="rounded-xl border border-red-200 bg-red-50 p-5 text-sm text-red-900">Referral records could not be verified. Try again later; this is not an empty register.</p> : rows.length ? <section aria-label="Referral commission records" className="divide-y divide-line overflow-hidden rounded-2xl border border-line bg-white">{rows.map(record => <article key={record.id} className="p-5"><div className="flex flex-wrap items-start justify-between gap-3"><div><h2 className="text-sm font-semibold">Referral commission record</h2><p className="mt-2 break-all text-xs text-gray">Record {record.id}</p><p className="mt-1 break-all text-xs text-gray">Referrer profile {record.referrerId}</p></div><p className="rounded-full border border-line px-3 py-1 text-xs font-semibold">{record.status}</p></div><dl className="mt-4 grid gap-4 text-xs sm:grid-cols-2"><div><dt className="text-gray">Created</dt><dd className="mt-1 font-semibold">{workspaceDate(record.createdAt)}</dd></div><div><dt className="text-gray">Payout date recorded</dt><dd className="mt-1 font-semibold">{workspaceDate(record.paidAt)}</dd></div></dl><p className="mt-4 text-xs text-gray">A recorded status or date does not verify a transfer.</p></article>)}</section> : <section className="rounded-2xl border border-line bg-white p-6"><h2 className="font-serif text-2xl">No referral records on this page</h2><p className="mt-2 text-sm text-gray">No rows were returned for this bounded page.</p></section>}
    {!unavailable && <nav aria-label="Referral commission pages" className="flex items-center justify-between gap-3 text-sm">{page > 1 ? <Link href={pageHref(page - 1)} className="font-semibold text-accent">Previous</Link> : <span/>}<span>Page {page} · Up to {pageSize} records</span>{hasMore ? <Link href={pageHref(page + 1)} className="font-semibold text-accent">Next</Link> : <span/>}</nav>}
  </div></AdminShell>;
}
