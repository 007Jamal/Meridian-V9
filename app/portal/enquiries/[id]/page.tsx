import Link from "next/link";
import {notFound} from "next/navigation";
import StatusBadge from "@/components/portal/StatusBadge";
import PortalWorkspaceState from "@/components/portal/PortalWorkspaceState";
import {loadClientEnquiries,portalDate} from "@/lib/portal-workspace-data";
import {isUuid} from "@/lib/client-commercial-policy";
export default async function EnquiryPage({params}:{params:Promise<{id:string}>}){
  const {id}=await params;if(!isUuid(id))notFound();const result=await loadClientEnquiries(1,id);
  if(!result.ok){if(result.status===404)notFound();return <PortalWorkspaceState error title="Enquiry unavailable" description="We could not verify access to this enquiry. Please try again later."/>;}
  const enquiry=result.rows[0];
  return <div className="space-y-7"><Link href="/portal/enquiries" className="text-sm font-semibold text-accent">Back to enquiries</Link><header className="flex flex-wrap justify-between gap-4"><div><h1 className="break-words font-serif text-4xl text-navy">{enquiry.service||"Your enquiry"}</h1><p className="mt-3 text-sm text-gray">Received {portalDate(enquiry.createdAt)}</p></div><StatusBadge status={enquiry.status}/></header><section className="rounded-2xl border border-line bg-white p-6"><h2 className="font-serif text-2xl text-navy">Your request</h2><p className="mt-4 whitespace-pre-wrap break-words text-sm leading-7 text-gray">{enquiry.message||"No request description was recorded."}</p><dl className="mt-6 grid gap-5 sm:grid-cols-3">{[["Business",enquiry.businessName],["Budget",enquiry.budget],["Timeline",enquiry.timeline]].map(([label,value])=><div key={label}><dt className="text-xs text-gray">{label}</dt><dd className="mt-1 text-sm">{value||"To discuss"}</dd></div>)}</dl></section><section className="rounded-2xl border border-line bg-white p-6"><h2 className="font-serif text-2xl text-navy">Update from Meridian</h2><p className="mt-4 whitespace-pre-wrap text-sm leading-7 text-gray">{enquiry.update||"Meridian has not shared an update for this request yet."}</p><Link href="/portal/support/new" className="mt-5 inline-block text-sm font-semibold text-accent">Prepare a question for Meridian</Link></section></div>;
}
