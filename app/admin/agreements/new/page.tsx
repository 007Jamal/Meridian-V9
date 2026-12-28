import {notFound,redirect} from "next/navigation";
import AdminShell from "@/components/admin/AdminShell";
import CommercialNav from "@/components/admin/CommercialNav";
import WorkspaceState from "@/components/admin/WorkspaceState";
import AgreementPreparation from "@/components/admin/AgreementPreparation";
import {getProposalAccess} from "@/lib/admin-proposals";
import {isUuid} from "@/lib/client-commercial-policy";

export default async function NewAgreementPage({searchParams}:{searchParams:Promise<{proposal?:string|string[]}>}){
  const access=await getProposalAccess();if(!access.canManage)redirect("/login?next=/admin/agreements/new");
  const id=(await searchParams).proposal;
  if(id===undefined)return <AdminShell title="Prepare agreement"><CommercialNav current="agreements"/><WorkspaceState title="Choose a source proposal" description="Start from a proposal so the client and agreed scope stay connected throughout the agreement review." href="/admin/proposals" label="Browse proposals"/></AdminShell>;
  if(!isUuid(id))notFound();
  const result=await access.supabase.from("proposals").select("id,proposal_number,title,status").eq("id",id).maybeSingle();
  if(result.error)return <AdminShell title="Prepare agreement"><WorkspaceState error title="Proposal unavailable" description="The source proposal could not be loaded. Please try again later."/></AdminShell>;
  if(!result.data)notFound();
  return <AdminShell title="Prepare agreement"><CommercialNav current="agreements"/><h1 className="font-serif text-4xl">Prepare agreement</h1><p className="mb-7 mt-3 text-sm text-gray">Set up the agreement's title, version and planned document.</p><AgreementPreparation proposal={result.data}/></AdminShell>;
}
