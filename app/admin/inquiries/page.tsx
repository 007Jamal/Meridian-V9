import Link from "next/link";
import { redirect } from "next/navigation";
import AdminShell from "@/components/admin/AdminShell";
import StatusBadge from "@/components/portal/StatusBadge";
import { getInquiryAccess, inquiryDate } from "@/lib/admin-inquiries";
import { inquiryListQuery } from "@/lib/inquiry-policy";
import { safeSearch } from "@/lib/admin-query";

export default async function InquiriesPage({ searchParams }: { searchParams: Promise<{ page?: string | string[]; q?: string | string[]; field?: string | string[] }> }) {
  const access = await getInquiryAccess();
  if (!access.canRead) redirect("/login?next=/admin/inquiries");
  const { page, q, field, error } = inquiryListQuery(await searchParams);
  const offset = (page - 1) * 25;
  let query = access.supabase.from("inquiries").select("id,name,email,business_name,service_interest,status,created_at").order("created_at", { ascending: false }).order("id", { ascending: false }).range(offset, offset + 25);
  if (q) query = query.ilike(field, `%${safeSearch(q)}%`);
  const result = error ? { data: null, error: { message: error } } : await query;
  const rows = (result.data ?? []).slice(0, 25);
  const pageUrl = (number: number) => `/admin/inquiries?${new URLSearchParams({ page: String(number), q, field })}`;
  const input = "mt-2 w-full rounded-lg border border-line bg-white px-3 py-2.5 text-sm";
  return <AdminShell title="Enquiries">
    <p className="text-xs font-semibold uppercase tracking-[0.14em] text-accent">Commercial</p><h1 className="mt-1 font-serif text-4xl">Enquiries</h1><p className="mt-2 text-sm text-gray">Review each request and prepare the next step for the client.</p>
    <form method="get" className="mt-6 grid items-end gap-3 sm:grid-cols-[180px_minmax(0,1fr)_auto_auto]" role="search" aria-label="Search enquiries">
      <label className="text-sm font-medium">Search by<select name="field" defaultValue={field} className={input}><option value="name">Contact name</option><option value="email">Email</option><option value="business_name">Business name</option><option value="service_interest">Service</option></select></label>
      <label className="text-sm font-medium">Search enquiries<input name="q" defaultValue={q} maxLength={100} className={input} /></label><button className="rounded-lg bg-navy px-5 py-3 text-sm font-semibold text-white">Search</button>{q && <Link href="/admin/inquiries" className="py-3 text-sm font-semibold text-accent">Clear search</Link>}
    </form>
    <section className="mt-6 divide-y divide-line overflow-hidden rounded-2xl border border-line bg-white" aria-label="Enquiry results">{result.error ? <p role="alert" className="p-6 text-sm text-red-800">{error || "Enquiries could not be loaded. Please try again later."}</p> : rows.length ? rows.map(row => <Link href={`/admin/inquiries/${row.id}`} key={row.id} className="flex flex-wrap items-start justify-between gap-4 p-5 hover:bg-pale"><div className="min-w-0"><h2 className="break-words text-sm font-semibold">{row.business_name || row.name}</h2><p className="mt-1 break-all text-xs text-gray">{row.name} · {row.email}</p><p className="mt-2 text-xs text-gray">{row.service_interest || "Service to be discussed"} · {inquiryDate(row.created_at)}</p></div><StatusBadge status={String(row.status).replaceAll("_", " ")} /></Link>) : <p className="p-6 text-sm text-gray">{q ? "No enquiries match this search." : page > 1 ? "No more enquiries on this page." : "No enquiries yet. New requests will appear here."}</p>}</section>
    {!result.error && <nav aria-label="Enquiry pages" className="mt-5 flex items-center gap-5 text-sm"><span>Page {page}</span>{page > 1 && <Link href={pageUrl(page - 1)} className="font-semibold text-accent">Previous</Link>}{(result.data?.length ?? 0) > 25 && page < 10000 && <Link href={pageUrl(page + 1)} className="font-semibold text-accent">Next</Link>}</nav>}
  </AdminShell>;
}
