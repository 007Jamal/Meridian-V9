import Link from "next/link";
import AdminShell from "@/components/admin/AdminShell";
import { requireAdminAccess } from "@/lib/admin-core";
import { adminTaxRecord } from "@/lib/admin-tax-policy";
import { financeDateLabel } from "@/lib/admin-finance-overview-policy";
import { operationsPage } from "@/lib/admin-operations-policy";

const pageSize = 25;

export default async function AdminTaxPage({ searchParams }: { searchParams: Promise<{ page?: string | string[] }> }) {
  const page = operationsPage((await searchParams).page);
  const access = await requireAdminAccess("finance.view");
  if (!access.allowed) return <AdminShell title="Tax records"><section className="rounded-2xl border border-line bg-white p-6"><h1 className="font-serif text-3xl">Tax records</h1><p className="mt-3 text-sm text-gray">Finance view permission is required to review tax records.</p></section></AdminShell>;

  const result = await access.supabase.from("tax_records").select("id,tax_name,tax_code,jurisdiction,rate,status,created_at,invoice_id,payment_id").order("created_at", { ascending: false }).order("id", { ascending: false }).range((page - 1) * pageSize, (page - 1) * pageSize + pageSize);
  let rows: ReturnType<typeof adminTaxRecord>[] = [];
  let unavailable = Boolean(result.error);
  if (!unavailable) {
    try { rows = (result.data ?? []).slice(0, pageSize).map(adminTaxRecord); }
    catch { unavailable = true; }
  }
  const hasMore = !unavailable && (result.data?.length ?? 0) > pageSize;
  const pageHref = (nextPage: number) => `/admin/tax?page=${nextPage}`;

  return <AdminShell title="Tax records"><div className="space-y-6">
    <header><p className="text-xs font-semibold uppercase tracking-[0.14em] text-accent">Finance</p><h1 className="mt-2 font-serif text-4xl">Tax records</h1><p className="mt-3 max-w-3xl text-sm leading-7 text-gray">Review recorded tax names, codes, jurisdictions, rates and linked invoice/payment IDs. This is a record register, not a tax calculation or filing system.</p></header>
    <section aria-label="Tax record limitations" className="rounded-2xl border border-amber-300 bg-amber-50 p-5"><h2 className="font-semibold">Tax totals and rate meaning are not verified</h2><p className="mt-2 text-sm leading-7 text-gray">The recovered tax record has no currency column, and the unit/meaning of its rate is unspecified. Taxable and tax amounts are omitted; rates are shown only as safely represented raw values, without a percent sign. No jurisdictional rule or currency is inferred from linked records.</p></section>
    {unavailable ? <p role="alert" className="rounded-xl border border-red-200 bg-red-50 p-5 text-sm text-red-900">Tax records could not be verified. Try again later; this is not an empty register.</p> : rows.length ? <section aria-label="Tax records" className="divide-y divide-line overflow-hidden rounded-2xl border border-line bg-white">{rows.map(record => <article key={record.id} className="p-5"><div className="flex flex-wrap items-start justify-between gap-3"><div><h2 className="font-semibold">{record.name}</h2><p className="mt-2 break-all text-xs text-gray">Record {record.id}</p></div><p className="rounded-full border border-line px-3 py-1 text-xs font-semibold">{record.status}</p></div><dl className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-4"><div><dt className="text-xs text-gray">Tax code</dt><dd className="mt-1 text-sm font-semibold">{record.code}</dd></div><div><dt className="text-xs text-gray">Jurisdiction</dt><dd className="mt-1 text-sm font-semibold">{record.jurisdiction}</dd></div><div><dt className="text-xs text-gray">Rate recorded</dt><dd className="mt-1 text-sm font-semibold">{record.rate ?? "Rate unavailable"}</dd></div><div><dt className="text-xs text-gray">Created</dt><dd className="mt-1 text-sm font-semibold">{financeDateLabel(record.createdAt)}</dd></div></dl><div className="mt-4 flex flex-wrap gap-4 text-xs text-gray">{record.invoiceId ? <p className="break-all">Invoice {record.invoiceId}</p> : null}{record.paymentId ? <p className="break-all">Payment {record.paymentId}</p> : null}{!record.invoiceId && !record.paymentId ? <p>No linked invoice or payment ID recorded</p> : null}</div></article>)}</section> : <section className="rounded-2xl border border-line bg-white p-6"><h2 className="font-serif text-2xl">No tax records on this page</h2><p className="mt-2 text-sm text-gray">No rows were returned for this bounded page.</p></section>}
    <nav aria-label="Tax record pages" className="flex items-center justify-between gap-3 text-sm">{!unavailable && page > 1 ? <Link href={pageHref(page - 1)} className="font-semibold text-accent">Previous</Link> : <span/>}<span>Page {page} · Up to {pageSize} records</span>{!unavailable && hasMore ? <Link href={pageHref(page + 1)} className="font-semibold text-accent">Next</Link> : <span/>}</nav>
  </div></AdminShell>;
}
