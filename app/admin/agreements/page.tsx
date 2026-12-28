import Link from "next/link";
import {redirect} from "next/navigation";
import AdminShell from "@/components/admin/AdminShell";
import CommercialNav from "@/components/admin/CommercialNav";
import WorkspaceState from "@/components/admin/WorkspaceState";
import StatusBadge from "@/components/portal/StatusBadge";
import {getProposalAccess} from "@/lib/admin-proposals";
import {structurePage} from "@/lib/commercial-structure";
import {workspaceDate} from "@/lib/admin-structure-data";

export default async function AgreementsPage({searchParams}:{searchParams:Promise<{page?:string|string[]}>}){
  const access=await getProposalAccess();if(!access.canRead)redirect("/login?next=/admin/agreements");
  const page=structurePage((await searchParams).page),offset=(page-1)*25;
  const result=await access.supabase.from("agreements").select("id,title,agreement_number,version_label,status,updated_at").order("created_at",{ascending:false}).order("id",{ascending:false}).range(offset,offset+25);
  const rows=(result.data??[]).slice(0,25);
  return <AdminShell title="Agreements"><CommercialNav current="agreements"/><header className="mb-7 flex flex-wrap items-end justify-between gap-4"><div><p className="text-xs font-semibold uppercase tracking-[0.14em] text-accent">Commercial</p><h1 className="mt-2 font-serif text-4xl">Agreements</h1><p className="mt-3 text-sm text-gray">Prepare document versions and review the client's recorded response.</p></div>{access.canManage&&<Link href="/admin/agreements/new" className="rounded-lg bg-navy px-4 py-3 text-sm font-semibold text-white">Prepare agreement</Link>}</header>
    {result.error?<WorkspaceState error title="Agreements unavailable" description="We could not load the agreement records. Please try again later."/>:rows.length?<section className="divide-y divide-line overflow-hidden rounded-2xl border border-line bg-white" aria-label="Agreement results">{rows.map(row=><Link key={row.id} href={`/admin/agreements/${row.id}`} className="flex flex-wrap items-start justify-between gap-4 p-5 hover:bg-pale"><div><h2 className="text-sm font-semibold">{row.title}</h2><p className="mt-2 break-all text-xs text-gray">{row.agreement_number} · Version {row.version_label}</p><p className="mt-1 text-xs text-gray">Updated {workspaceDate(row.updated_at)}</p></div><StatusBadge status={String(row.status).replaceAll("_"," ")}/></Link>)}</section>:<WorkspaceState title="No agreements on this page" description="Agreements prepared for client review will appear here." href="/admin/proposals" label="Review proposals"/>}
    {!result.error&&<nav aria-label="Agreement pages" className="mt-5 flex items-center gap-5 text-sm"><span>Page {page}</span>{page>1&&<Link href={`/admin/agreements?page=${page-1}`} className="font-semibold text-accent">Previous</Link>}{(result.data?.length??0)>25&&page<10000&&<Link href={`/admin/agreements?page=${page+1}`} className="font-semibold text-accent">Next</Link>}</nav>}
  </AdminShell>;
}
