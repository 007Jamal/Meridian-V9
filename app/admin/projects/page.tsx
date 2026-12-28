import Link from "next/link";
import {redirect} from "next/navigation";
import AdminShell from "@/components/admin/AdminShell";
import CommercialNav from "@/components/admin/CommercialNav";
import WorkspaceState from "@/components/admin/WorkspaceState";
import StatusBadge from "@/components/portal/StatusBadge";
import {workspaceAccess,workspaceDate} from "@/lib/admin-structure-data";
import {structurePage} from "@/lib/commercial-structure";

export default async function ProjectsPage({searchParams}:{searchParams:Promise<{page?:string|string[]}>}){
  const access=await workspaceAccess("projects.view","projects.manage");if(!access.canRead)redirect("/login?next=/admin/projects");
  const page=structurePage((await searchParams).page),offset=(page-1)*25;
  const result=await access.supabase.from("projects").select("id,title,status,service_type,updated_at").order("updated_at",{ascending:false}).order("id",{ascending:false}).range(offset,offset+25);
  return <AdminShell title="Projects"><CommercialNav current="projects"/><div className="mb-7 flex flex-wrap items-end justify-between gap-4"><div><h1 className="font-serif text-4xl">Projects</h1><p className="mt-3 text-sm text-gray">Open a delivery workspace to review its plan, team, updates and documents.</p></div>{access.canManage&&<Link href="/admin/projects/templates" className="rounded-xl border border-line bg-white px-4 py-3 text-sm font-semibold text-accent">Prepare delivery template</Link>}</div>
    {result.error?<WorkspaceState error title="Projects unavailable" description="We could not load project records. Please try again later."/>:result.data?.length?<section className="divide-y divide-line overflow-hidden rounded-2xl border border-line bg-white" aria-label="Project results">{result.data.slice(0,25).map(row=><Link key={row.id} href={`/admin/projects/${row.id}`} className="flex flex-wrap items-start justify-between gap-4 p-5 hover:bg-pale"><div><h2 className="text-sm font-semibold">{row.title}</h2><p className="mt-2 text-xs text-gray">{row.service_type||"Meridian delivery"} · Updated {workspaceDate(row.updated_at)}</p></div><StatusBadge status={String(row.status).replaceAll("_"," ")}/></Link>)}</section>:<WorkspaceState title="No projects on this page" description="Delivery workspaces appear here when projects are ready to be planned." href="/admin/activations" label="Review client activation"/>}
    {!result.error&&<nav aria-label="Project pages" className="mt-5 flex items-center gap-5 text-sm"><span>Page {page}</span>{page>1&&<Link href={`/admin/projects?page=${page-1}`} className="font-semibold text-accent">Previous</Link>}{(result.data?.length??0)>25&&page<10000&&<Link href={`/admin/projects?page=${page+1}`} className="font-semibold text-accent">Next</Link>}</nav>}
  </AdminShell>;
}
