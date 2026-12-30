import Link from "next/link";
import {notFound,redirect} from "next/navigation";
import AdminShell from "@/components/admin/AdminShell";
import CommercialNav from "@/components/admin/CommercialNav";
import WorkspaceState from "@/components/admin/WorkspaceState";
import StatusBadge from "@/components/portal/StatusBadge";
import AgreementRevisionPreparation from "@/components/admin/AgreementRevisionPreparation";
import {getProposalAccess} from "@/lib/admin-proposals";
import {agreementColumns,workspaceDate} from "@/lib/admin-structure-data";
import {isUuid} from "@/lib/client-commercial-policy";

export default async function AgreementPage({params}:{params:Promise<{id:string}>}){
  const {id}=await params;const access=await getProposalAccess();if(!access.canRead)redirect(`/login?next=${encodeURIComponent(`/admin/agreements/${id}`)}`);
  if(!isUuid(id))notFound();
  const result=await access.supabase.from("agreements").select(agreementColumns).eq("id",id).maybeSingle();
  if(result.error)return <AdminShell title="Agreement"><WorkspaceState error title="Agreement unavailable" description="We could not load this agreement. Please try again later."/></AdminShell>;
  if(!result.data)notFound();const row=result.data;
  return <AdminShell title="Agreement"><CommercialNav current="agreements"/><Link href="/admin/agreements" className="text-sm font-semibold text-accent">Back to agreements</Link><header className="mt-5 flex flex-wrap items-start justify-between gap-4"><div><p className="break-all text-xs font-semibold uppercase tracking-[0.12em] text-accent">{row.agreement_number}</p><h1 className="mt-2 font-serif text-4xl">{row.title}</h1><p className="mt-3 text-sm text-gray">Version {row.version_label}</p></div><StatusBadge status={String(row.status).replaceAll("_"," ")}/></header>
    <div className="mt-7 grid gap-6 lg:grid-cols-[minmax(0,1fr)_300px]"><div className="space-y-6"><section className="rounded-2xl border border-line bg-white p-6"><h2 className="font-serif text-2xl">Document and version</h2><dl className="mt-5 grid gap-5 sm:grid-cols-2"><div><dt className="text-xs text-gray">Document</dt><dd className="mt-1 text-sm">{row.document_file_id?"Document reference attached":"Document not attached"}</dd></div><div><dt className="text-xs text-gray">Issued</dt><dd className="mt-1 text-sm">{workspaceDate(row.issued_at)}</dd></div><div><dt className="text-xs text-gray">Created</dt><dd className="mt-1 text-sm">{workspaceDate(row.created_at)}</dd></div><div><dt className="text-xs text-gray">Last updated</dt><dd className="mt-1 text-sm">{workspaceDate(row.updated_at)}</dd></div></dl><p className="mt-5 text-xs leading-6 text-gray">Document preview and revision issue are not available in this workspace yet. Issued versions must remain part of the client record.</p></section>
    <section className="rounded-2xl border border-line bg-white p-6"><h2 className="font-serif text-2xl">Client response record</h2><dl className="mt-5 grid gap-5 sm:grid-cols-2"><div><dt className="text-xs text-gray">Accepted</dt><dd className="mt-1 text-sm">{workspaceDate(row.accepted_at)}</dd></div><div><dt className="text-xs text-gray">Acceptance actor</dt><dd className="mt-1 text-sm">{row.accepted_by?"Client response actor recorded":"Not recorded"}</dd></div><div><dt className="text-xs text-gray">Declined</dt><dd className="mt-1 text-sm">{workspaceDate(row.declined_at)}</dd></div></dl><p className="mt-5 text-sm leading-6 text-gray">Agreement acceptance must reference the correct issued version before activation can proceed.</p></section></div>
    <aside className="space-y-5"><section className="rounded-2xl border border-line bg-white p-6"><h2 className="font-serif text-2xl">Connected work</h2><div className="mt-5 flex flex-col gap-4 text-sm font-semibold text-accent">{isUuid(row.proposal_id)&&<Link href={`/admin/proposals/${row.proposal_id}`}>View source proposal</Link>}<Link href={`/admin/activations/review?agreement=${id}`}>Review activation readiness</Link><Link href="/admin/invoices">Open billing workspace</Link>{isUuid(row.project_id)&&<Link href={`/admin/projects/${row.project_id}`}>Open project workspace</Link>}</div></section>{row.issued_at&&access.canManage?<AgreementRevisionPreparation currentVersion={row.version_label}/>:<section className="rounded-2xl border border-line bg-white p-6"><h2 className="font-serif text-xl">Revisions</h2><p className="mt-3 text-sm leading-6 text-gray">Revision preparation is available to agreement managers after an agreement version has been issued.</p></section>}</aside></div>
  </AdminShell>;
}
