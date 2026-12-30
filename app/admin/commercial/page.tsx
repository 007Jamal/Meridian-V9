import Link from "next/link";
import {redirect} from "next/navigation";
import AdminShell from "@/components/admin/AdminShell";
import CommercialNav from "@/components/admin/CommercialNav";
import {getProposalAccess} from "@/lib/admin-proposals";
import {commercialStages} from "@/lib/commercial-structure";

export default async function CommercialWorkspace(){
  const access=await getProposalAccess();
  if(!access.canRead)redirect("/login?next=/admin/commercial");
  return <AdminShell title="Client lifecycle"><CommercialNav/><p className="text-xs font-semibold uppercase tracking-[0.14em] text-accent">Commercial workspace</p><h1 className="mt-2 font-serif text-4xl">Client lifecycle</h1><p className="mt-3 max-w-3xl text-sm leading-7 text-gray">Follow a request from enquiry through commercial review, activation and delivery. Stages can return for revision, wait for information or close without starting a project.</p><div className="mt-7 grid gap-4 sm:grid-cols-2 xl:grid-cols-3">{commercialStages.map((stage,index)=><Link key={stage.key} href={stage.href} className="rounded-2xl border border-line bg-white p-6 hover:border-accent"><span className="text-xs font-semibold text-accent">Stage {index+1}</span><h2 className="mt-3 font-serif text-2xl">{stage.label}</h2><p className="mt-2 text-sm leading-6 text-gray">{stage.description}</p><span className="mt-5 inline-block text-sm font-semibold text-accent">Open {stage.label.toLowerCase()} →</span></Link>)}</div><section className="mt-7 rounded-2xl border border-line bg-white p-6"><h2 className="font-serif text-2xl">Before delivery starts</h2><p className="mt-3 max-w-3xl text-sm leading-7 text-gray">Proposal acceptance, the agreement version, payment conditions and activation approval each need a recorded decision. An account, enquiry or paid invoice on its own does not authorize project activation.</p></section></AdminShell>;
}
