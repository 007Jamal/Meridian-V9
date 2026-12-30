import Link from "next/link";
import {notFound,redirect} from "next/navigation";
import AdminShell from "@/components/admin/AdminShell";
import CommercialNav from "@/components/admin/CommercialNav";
import ActivationChecklist from "@/components/admin/ActivationChecklist";
import WorkspaceState from "@/components/admin/WorkspaceState";
import {workspaceAccess} from "@/lib/admin-structure-data";
import {isUuid} from "@/lib/client-commercial-policy";

export default async function ActivationReviewPage({searchParams}:{searchParams:Promise<{agreement?:string|string[]}>}){
  const access=await workspaceAccess("clients.view","clients.manage");if(!access.canRead)redirect("/login?next=/admin/activations");
  const id=(await searchParams).agreement;
  if(id===undefined)return <AdminShell title="Activation readiness"><CommercialNav current="activation"/><WorkspaceState title="Choose an agreement to review" description="An activation review follows the proposal and agreement for the same client." href="/admin/agreements" label="Browse agreements"/></AdminShell>;
  if(!isUuid(id))notFound();
  const agreement=await access.supabase.from("agreements").select("id,title,status,proposal_id,project_id,issued_at,accepted_at,accepted_by").eq("id",id).maybeSingle();
  if(agreement.error)return <AdminShell title="Activation readiness"><WorkspaceState error title="Agreement unavailable" description="The source agreement could not be loaded for review."/></AdminShell>;
  if(!agreement.data)notFound();const row=agreement.data;
  const [proposal,activation]=await Promise.all([
    isUuid(row.proposal_id)?access.supabase.from("proposals").select("id,status,issued_at").eq("id",row.proposal_id).maybeSingle():Promise.resolve({data:null,error:null}),
    access.supabase.from("client_activation_records").select("id,activation_status,approved_at,approved_by").eq("agreement_id",id).order("created_at",{ascending:false}).limit(1).maybeSingle(),
  ]);
  const proposalFact=proposal.error||!proposal.data?null:proposal.data.status==="accepted"&&Boolean(proposal.data.issued_at);
  const agreementFact=row.status==="accepted"?(row.accepted_at&&row.accepted_by&&row.issued_at?true:null):false;
  const approvalFact=activation.error||!activation.data?null:activation.data.activation_status==="approved"&&Boolean(activation.data.approved_at&&activation.data.approved_by);
  return <AdminShell title="Activation readiness"><CommercialNav current="activation"/><h1 className="font-serif text-4xl">Activation review</h1><p className="mb-7 mt-3 text-sm text-gray">Readiness for {row.title}</p><div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_300px]"><ActivationChecklist facts={{proposal:proposalFact,agreement:agreementFact,finance:null,approval:approvalFact}}/><aside className="rounded-2xl border border-line bg-white p-6"><h2 className="font-serif text-2xl">Source records</h2><div className="mt-5 flex flex-col gap-4 text-sm font-semibold text-accent"><Link href={`/admin/agreements/${id}`}>Review agreement</Link>{isUuid(row.proposal_id)&&<Link href={`/admin/proposals/${row.proposal_id}`}>Review proposal</Link>}<Link href="/admin/invoices">Review billing</Link>{isUuid(row.project_id)&&<Link href={`/admin/projects/${row.project_id}`}>Open project workspace</Link>}{activation.data&&<Link href={`/admin/activations/${activation.data.id}`}>View activation record</Link>}</div><p className="mt-5 text-xs leading-6 text-gray">Financial clearance still needs verification. This review does not change an approval or create a project.</p></aside></div></AdminShell>;
}
