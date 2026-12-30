import Link from "next/link";
import {notFound} from "next/navigation";
import StatusBadge from "@/components/portal/StatusBadge";
import PortalWorkspaceState from "@/components/portal/PortalWorkspaceState";
import SupportFollowUpPreparation from "@/components/portal/SupportFollowUpPreparation";
import {loadClientSupport,portalDate} from "@/lib/portal-workspace-data";
import {isUuid} from "@/lib/client-commercial-policy";
export default async function SupportDetailPage({params}:{params:Promise<{id:string}>}){
  const {id}=await params;if(!isUuid(id))notFound();const result=await loadClientSupport(1,id);
  if(!result.ok){if(result.status===404)notFound();return <PortalWorkspaceState error title="Support request unavailable" description="We could not verify access to this support request."/>;}
  const support=result.rows[0];
  return <div className="space-y-7"><Link href="/portal/support" className="text-sm font-semibold text-accent">Back to support</Link><header className="flex flex-wrap justify-between gap-4"><div><h1 className="break-words font-serif text-4xl text-navy">{support.title}</h1><p className="mt-3 text-sm text-gray">Opened {portalDate(support.createdAt)}</p></div><StatusBadge status={support.status}/></header><section className="rounded-2xl border border-line bg-white p-6"><h2 className="font-serif text-2xl text-navy">Your support request</h2><p className="mt-4 whitespace-pre-wrap break-words text-sm leading-7 text-gray">{support.description||"No description was recorded."}</p></section><section className="rounded-2xl border border-line bg-white p-6"><h2 className="font-serif text-2xl text-navy">Update from Meridian</h2><p className="mt-4 whitespace-pre-wrap text-sm leading-7 text-gray">{support.update||"No update has been shared yet."}</p>{support.resolvedAt&&<p className="mt-4 text-xs text-gray">Resolution recorded {portalDate(support.resolvedAt)}</p>}</section><SupportFollowUpPreparation allowed={support.followUpAllowed}/><Link href="/portal/support/new" className="inline-block text-sm font-semibold text-accent">Prepare another support request</Link></div>;
}
