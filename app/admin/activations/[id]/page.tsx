import Link from "next/link";
import {notFound,redirect} from "next/navigation";
import AdminShell from "@/components/admin/AdminShell";
import CommercialNav from "@/components/admin/CommercialNav";
import WorkspaceState from "@/components/admin/WorkspaceState";
import StatusBadge from "@/components/portal/StatusBadge";
import {workspaceAccess,activationColumns,workspaceDate} from "@/lib/admin-structure-data";
import {isUuid} from "@/lib/client-commercial-policy";

export default async function ActivationRecordPage({params}:{params:Promise<{id:string}>}){
  const {id}=await params;const access=await workspaceAccess("clients.view","clients.manage");if(!access.canRead)redirect("/login?next=/admin/activations");
  if(!isUuid(id))notFound();
  const result=await access.supabase.from("client_activation_records").select(activationColumns).eq("id",id).maybeSingle();
  if(result.error)return <AdminShell title="Activation record"><WorkspaceState error title="Activation unavailable" description="We could not load the activation record. Please try again later."/></AdminShell>;
  if(!result.data)notFound();const row=result.data;
  return <AdminShell title="Activation record"><CommercialNav current="activation"/><Link href="/admin/activations" className="text-sm font-semibold text-accent">Back to activation reviews</Link><header className="mt-5 flex flex-wrap justify-between gap-4"><h1 className="font-serif text-4xl">Activation record</h1><StatusBadge status={String(row.activation_status).replaceAll("_"," ")}/></header><section className="mt-7 rounded-2xl border border-line bg-white p-6"><h2 className="font-serif text-2xl">Decision record</h2><p className="mt-4 whitespace-pre-wrap text-sm leading-7 text-gray">{row.reason||"No decision explanation has been recorded."}</p><dl className="mt-6 grid gap-5 sm:grid-cols-3"><div><dt className="text-xs text-gray">Created</dt><dd className="mt-1 text-sm">{workspaceDate(row.created_at)}</dd></div><div><dt className="text-xs text-gray">Approved</dt><dd className="mt-1 text-sm">{workspaceDate(row.approved_at)}</dd></div><div><dt className="text-xs text-gray">Approver</dt><dd className="mt-1 text-sm">{row.approved_by?"Approver recorded":"Not recorded"}</dd></div></dl><div className="mt-7 flex flex-wrap gap-5 text-sm font-semibold text-accent">{isUuid(row.agreement_id)&&<Link href={`/admin/activations/review?agreement=${row.agreement_id}`}>Review readiness</Link>}{isUuid(row.proposal_id)&&<Link href={`/admin/proposals/${row.proposal_id}`}>Source proposal</Link>}{isUuid(row.project_id)&&<Link href={`/admin/projects/${row.project_id}`}>Open project workspace</Link>}</div></section></AdminShell>;
}
