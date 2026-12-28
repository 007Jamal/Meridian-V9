import Link from "next/link";
import { loadAccountDocuments } from "@/lib/portal-account-data";
import { portalPage } from "@/lib/portal-workspace-policy";
import PortalPagination from "@/components/portal/PortalPagination";
import PortalWorkspaceState from "@/components/portal/PortalWorkspaceState";

export default async function DocumentsPage({ searchParams }: { searchParams: Promise<{ page?: string | string[] }> }) {
  const page = portalPage((await searchParams).page), result = await loadAccountDocuments(page);
  return <div className="space-y-7">
    <section><p className="text-xs font-semibold uppercase tracking-[0.14em] text-accent">Your files</p><h1 className="mt-1 font-serif text-4xl text-navy">Documents</h1><p className="mt-2 max-w-xl text-sm leading-6 text-gray">Client-visible proposals, project documents and other files shared with your account.</p></section>
    {!result.ok ? <PortalWorkspaceState error title="Documents unavailable" description="We could not verify and load the documents shared with your account. Please try again." href={`/portal/documents?page=${page}`} label="Try again"/> : <>
      {result.rows.length ? <section aria-label="Shared documents" className="divide-y divide-line overflow-hidden rounded-2xl border border-line bg-white">{result.rows.map(document => <Link key={document.id} href={`/portal/documents/${document.id}`} className="block p-5 hover:bg-pale sm:p-6"><h2 className="break-words text-sm font-semibold text-navy">{document.title}</h2><div className="mt-2 flex flex-wrap gap-x-4 gap-y-2 text-xs text-gray"><span className="capitalize">{document.type}</span>{document.number && <span>{document.number}</span>}<span>Version {document.version}</span></div>{document.description && <p className="mt-3 max-w-2xl break-words text-sm leading-6 text-gray">{document.description}</p>}<p className="mt-4 text-xs font-semibold text-accent">Review document details</p></Link>)}</section> : <PortalWorkspaceState title="No documents on this page" description="Active client-visible documents shared with your account, organization or projects will appear here."/>}
      <PortalPagination page={page} hasMore={result.hasMore} base="/portal/documents" label="Document pages"/>
    </>}
    <nav aria-label="Document workspaces" className="flex flex-wrap gap-4 text-sm font-semibold text-accent"><Link href="/portal/agreements">Agreements</Link><Link href="/portal/invoices">Invoices and receipts</Link><Link href="/portal/support/new">Prepare a document question</Link></nav>
  </div>;
}
