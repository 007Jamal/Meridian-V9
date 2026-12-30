import Link from "next/link";
import { getCommercialList } from "@/lib/client-commercial-data";
import type { CommercialKind } from "@/lib/client-commercial-policy";
import StatusBadge from "@/components/portal/StatusBadge";

export default async function CommercialList({ kind, page }: { kind: CommercialKind; page: number }) {
  const title = kind === "proposal" ? "Proposals" : "Agreements";
  const path = kind === "proposal" ? "/portal/proposals" : "/portal/agreements";
  const result = await getCommercialList(kind, page);
  return <div className="space-y-6">
    <section><p className="text-xs font-semibold uppercase tracking-[0.14em] text-accent">Your documents</p><h1 className="mt-2 font-serif text-4xl text-navy">{title}</h1><p className="mt-3 max-w-2xl text-sm leading-6 text-gray">Review the documents Meridian has issued to you or your organization, and keep track of your responses.</p></section>
    <nav aria-label="Commercial documents" className="flex gap-4 text-sm"><Link href="/portal/proposals" aria-current={kind === "proposal" ? "page" : undefined} className="font-semibold text-accent underline underline-offset-4">Proposals</Link><Link href="/portal/agreements" aria-current={kind === "agreement" ? "page" : undefined} className="font-semibold text-accent underline underline-offset-4">Agreements</Link></nav>
    {!result.ok ? <section role="alert" className="rounded-2xl border border-line bg-white p-6"><p className="text-sm text-gray">{result.error}</p><Link href={path} className="mt-4 inline-block text-sm font-semibold text-accent underline">Reload</Link></section>
      : <>
        <section className="overflow-hidden rounded-2xl border border-line bg-white">
          {result.rows.length ? <div className="divide-y divide-line">{result.rows.map(document => <Link key={document.id} href={`${path}/${document.id}`} className="flex flex-wrap items-center justify-between gap-4 p-5 hover:bg-pale sm:p-6"><div><p className="text-xs text-gray">{document.number}{document.version_label ? ` · ${document.version_label}` : ""}</p><h2 className="mt-1 font-serif text-2xl text-navy">{document.title}</h2><p className="mt-2 text-xs text-gray">Open document and response history</p></div><StatusBadge status={document.status} /></Link>)}</div>
            : <div className="p-7"><h2 className="font-serif text-2xl text-navy">{page === 1 ? `No issued ${title.toLowerCase()} yet.` : "No more documents on this page."}</h2><p className="mt-2 text-sm leading-6 text-gray">Your issued documents will appear here when they are ready to review.</p></div>}
        </section>
        {(page > 1 || result.hasMore) && <nav aria-label={`${title} pages`} className="flex justify-between text-sm font-semibold text-accent">{page > 1 ? <Link href={`${path}?page=${page - 1}`}>Previous page</Link> : <span />}{result.hasMore && <Link href={`${path}?page=${page + 1}`}>Next page</Link>}</nav>}
      </>}
  </div>;
}
