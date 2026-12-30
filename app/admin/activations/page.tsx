import Link from "next/link";
import {redirect} from "next/navigation";
import AdminShell from "@/components/admin/AdminShell";
import CommercialNav from "@/components/admin/CommercialNav";
import WorkspaceState from "@/components/admin/WorkspaceState";
import StatusBadge from "@/components/portal/StatusBadge";
import {workspaceAccess,workspaceDate} from "@/lib/admin-structure-data";
import {structurePage} from "@/lib/commercial-structure";

export default async function ActivationsPage({searchParams}:{searchParams:Promise<{page?:string|string[]}>}){
  const access=await workspaceAccess("clients.view","clients.manage");if(!access.canRead)redirect("/login?next=/admin/activations");
  const page=structurePage((await searchParams).page),offset=(page-1)*25;
  const result=await access.supabase.from("client_activation_records").select("id,activation_status,reason,created_at").order("created_at",{ascending:false}).order("id",{ascending:false}).range(offset,offset+25);
  return <AdminShell title="Client activation"><CommercialNav current="activation"/><h1 className="font-serif text-4xl">Client activation</h1><p className="mb-7 mt-3 max-w-3xl text-sm leading-7 text-gray">Review commercial acceptance, financial conditions and the recorded decision to begin delivery.</p>
    {result.error?<WorkspaceState error title="Activation records unavailable" description="We could not load activation reviews. Please try again later."/>:result.data?.length?<section className="divide-y divide-line overflow-hidden rounded-2xl border border-line bg-white" aria-label="Activation results">{result.data.slice(0,25).map(row=><Link href={`/admin/activations/${row.id}`} key={row.id} className="flex flex-wrap items-start justify-between gap-4 p-5 hover:bg-pale"><div><h2 className="text-sm font-semibold">{row.reason||"Client activation review"}</h2><p className="mt-2 text-xs text-gray">Created {workspaceDate(row.created_at)}</p></div><StatusBadge status={String(row.activation_status).replaceAll("_"," ")}/></Link>)}</section>:<WorkspaceState title="No activation reviews on this page" description="Start a readiness review from the relevant agreement. Review does not automatically approve activation." href="/admin/agreements" label="Review agreements"/>}
    {!result.error&&<nav aria-label="Activation pages" className="mt-5 flex items-center gap-5 text-sm"><span>Page {page}</span>{page>1&&<Link href={`/admin/activations?page=${page-1}`} className="font-semibold text-accent">Previous</Link>}{(result.data?.length??0)>25&&page<10000&&<Link href={`/admin/activations?page=${page+1}`} className="font-semibold text-accent">Next</Link>}</nav>}
  </AdminShell>;
}
