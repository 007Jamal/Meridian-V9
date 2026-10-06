import { getPortalDocuments } from "@/lib/portal-data";
import DocumentOpenButton from "@/components/portal/DocumentOpenButton";

export default async function DocumentsPage() {
  const documents = await getPortalDocuments();
  return <div className="space-y-7">
    <section><p className="text-xs font-semibold uppercase tracking-[0.14em] text-accent">Your files</p><h1 className="mt-1 font-serif text-4xl text-navy">Documents</h1><p className="mt-2 max-w-xl text-sm leading-6 text-gray">Client-visible proposals, project documents and other files shared with your account.</p></section>
    <section className="overflow-hidden rounded-2xl border border-line bg-white">
      {documents.length ? <div className="divide-y divide-line">{documents.map((document) => <article key={document.id} className="flex flex-col gap-4 p-4 sm:flex-row sm:items-center sm:justify-between sm:p-5"><div className="min-w-0"><p className="text-sm font-semibold text-navy">{document.title}</p><div className="mt-1 flex flex-wrap gap-x-3 gap-y-1 text-[11px] text-gray"><span>{document.document_type || "Document"}</span>{document.document_number ? <span>{document.document_number}</span> : null}<span>Version {document.version_number ?? 1}</span></div>{document.description ? <p className="mt-2 max-w-2xl text-xs leading-5 text-gray">{document.description}</p> : null}</div><DocumentOpenButton mediaFileId={document.media_file_id} documentId={document.id}/></article>)}</div> : <div className="p-8"><h2 className="font-serif text-2xl text-navy">No documents yet.</h2><p className="mt-2 max-w-lg text-sm leading-6 text-gray">Documents shared with your account will appear here. You’ll be able to open them without managing storage links yourself.</p></div>}
    </section>
  </div>;
}
