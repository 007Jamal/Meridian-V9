import Link from "next/link";
import { redirect } from "next/navigation";
import AdminShell from "@/components/admin/AdminShell";
import { requireAdminAccess } from "@/lib/admin-core";

const PAGE_SIZE = 50;

function safePage(value: string | string[] | undefined) {
  const parsed = Number(Array.isArray(value) ? value[0] : value);
  return Number.isInteger(parsed) && parsed > 0 ? Math.min(parsed, 10_000) : 1;
}

function Pager({ page, hasMore, base }: { page: number; hasMore: boolean; base: string }) {
  return <nav aria-label={`${base === "/admin/seo" ? "SEO metadata" : "Redirect"} pages`} className="mt-4 flex items-center justify-between text-sm">
    {page > 1 ? <Link className="font-semibold text-accent" href={`${base}?page=${page - 1}`}>Previous page</Link> : <span />}
    <span className="text-gray">Page {page}</span>
    {hasMore ? <Link className="font-semibold text-accent" href={`${base}?page=${page + 1}`}>Next page</Link> : <span />}
  </nav>;
}

export default async function SeoReviewPage({ searchParams }: { searchParams: Promise<{ page?: string | string[] }> }) {
  const page = safePage((await searchParams).page);
  const { supabase, allowed } = await requireAdminAccess("content.view");
  if (!allowed) redirect("/login?next=/admin/seo");
  const start = (page - 1) * PAGE_SIZE;
  const [metadataResult, redirectsResult] = await Promise.all([
    supabase.from("seo_metadata").select("id,path,entity_type,title,description,canonical_url,robots_index,robots_follow,updated_at").order("updated_at", { ascending: false }).range(start, start + PAGE_SIZE),
    supabase.from("seo_redirects").select("id,source_path,destination_path,status_code,is_active,reason,updated_at").order("updated_at", { ascending: false }).range(start, start + PAGE_SIZE),
  ]);
  const metadata = metadataResult.data ?? [];
  const redirects = redirectsResult.data ?? [];
  const metadataHasMore = metadata.length > PAGE_SIZE;
  const redirectsHasMore = redirects.length > PAGE_SIZE;

  return <AdminShell title="SEO review">
    <div className="space-y-7">
      <header>
        <p className="text-xs font-semibold uppercase tracking-[0.14em] text-accent">Public content</p>
        <h1 className="mt-2 font-serif text-4xl">SEO review</h1>
        <p className="mt-3 max-w-3xl text-sm leading-7 text-gray">Review stored page metadata and redirects. This screen does not edit or publish SEO settings; live route output and sitemap behavior still need acceptance checks.</p>
      </header>
      <section aria-labelledby="seo-metadata-heading" className="rounded-2xl border border-line bg-white p-5 sm:p-7">
        <div className="flex flex-wrap items-end justify-between gap-3"><div><h2 id="seo-metadata-heading" className="font-serif text-2xl">Page metadata</h2><p className="mt-1 text-sm text-gray">Title, description, canonical and robots directives.</p></div><span className="text-xs text-gray">Up to {PAGE_SIZE} records per page</span></div>
        {metadataResult.error ? <p role="alert" className="mt-5 rounded-xl border border-amber-300 bg-amber-50 p-4 text-sm leading-6">SEO metadata is unavailable. The query failed and no metadata is shown.</p> : metadata.length === 0 ? <p className="mt-5 rounded-xl bg-pale p-4 text-sm text-gray">No SEO metadata records were returned for this page.</p> : <>
          <div className="mt-5 overflow-x-auto rounded-xl border border-line"><table className="w-full min-w-[760px] text-left text-sm"><caption className="sr-only">SEO metadata records, page {page}</caption><thead className="bg-pale"><tr>{["Path", "Type", "Title", "Description", "Canonical", "Index", "Follow", "Updated"].map(label => <th key={label} scope="col" className="px-3 py-3 font-semibold">{label}</th>)}</tr></thead><tbody>{metadata.slice(0, PAGE_SIZE).map(row => <tr key={row.id} className="border-t border-line align-top"><th scope="row" className="px-3 py-3 font-medium">{row.path || "No path"}</th><td className="px-3 py-3">{row.entity_type}</td><td className="max-w-56 px-3 py-3">{row.title || "Not set"}</td><td className="max-w-64 px-3 py-3">{row.description || "Not set"}</td><td className="max-w-56 break-all px-3 py-3">{row.canonical_url || "Not set"}</td><td className="px-3 py-3">{row.robots_index ? "Yes" : "No"}</td><td className="px-3 py-3">{row.robots_follow ? "Yes" : "No"}</td><td className="whitespace-nowrap px-3 py-3">{row.updated_at || "Not recorded"}</td></tr>)}</tbody></table></div>
          <Pager page={page} hasMore={metadataHasMore} base="/admin/seo" />
        </>}
      </section>
      <section aria-labelledby="seo-redirects-heading" className="rounded-2xl border border-line bg-white p-5 sm:p-7">
        <div className="flex flex-wrap items-end justify-between gap-3"><div><h2 id="seo-redirects-heading" className="font-serif text-2xl">Redirects</h2><p className="mt-1 text-sm text-gray">Stored source paths, destinations and response codes.</p></div><span className="text-xs text-gray">Up to {PAGE_SIZE} records per page</span></div>
        {redirectsResult.error ? <p role="alert" className="mt-5 rounded-xl border border-amber-300 bg-amber-50 p-4 text-sm leading-6">Redirect records are unavailable. The query failed and no rules are shown.</p> : redirects.length === 0 ? <p className="mt-5 rounded-xl bg-pale p-4 text-sm text-gray">No redirect records were returned for this page.</p> : <>
          <div className="mt-5 overflow-x-auto rounded-xl border border-line"><table className="w-full min-w-[600px] text-left text-sm"><caption className="sr-only">SEO redirect records, page {page}</caption><thead className="bg-pale"><tr>{["Source", "Destination", "Code", "Active", "Reason", "Updated"].map(label => <th key={label} scope="col" className="px-3 py-3 font-semibold">{label}</th>)}</tr></thead><tbody>{redirects.slice(0, PAGE_SIZE).map(row => <tr key={row.id} className="border-t border-line align-top"><th scope="row" className="px-3 py-3 font-medium">{row.source_path}</th><td className="break-all px-3 py-3">{row.destination_path}</td><td className="px-3 py-3">{row.status_code}</td><td className="px-3 py-3">{row.is_active ? "Active" : "Inactive"}</td><td className="max-w-64 px-3 py-3">{row.reason || "No reason recorded"}</td><td className="whitespace-nowrap px-3 py-3">{row.updated_at || "Not recorded"}</td></tr>)}</tbody></table></div>
          <Pager page={page} hasMore={redirectsHasMore} base="/admin/seo" />
        </>}
      </section>
      <p className="text-sm leading-7 text-gray">Redirect execution and dynamic metadata consumption are separate acceptance items. A stored row does not prove it is active in public routing.</p>
    </div>
  </AdminShell>;
}
