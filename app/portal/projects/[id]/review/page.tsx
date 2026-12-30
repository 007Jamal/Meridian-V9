import Link from "next/link";
import {notFound} from "next/navigation";
import PortalWorkspaceState from "@/components/portal/PortalWorkspaceState";
import DeliveryReviewPreparation from "@/components/portal/DeliveryReviewPreparation";
import {loadDeliveryReview} from "@/lib/portal-workspace-data";
import {isUuid} from "@/lib/client-commercial-policy";
export default async function DeliveryReviewPage({params}:{params:Promise<{id:string}>}){
  const {id}=await params;if(!isUuid(id))notFound();const result=await loadDeliveryReview(id);
  if(!result.ok){if(result.status===404)notFound();return <PortalWorkspaceState error title="Delivery review unavailable" description="We could not verify access to this project's review."/>;}
  const project=result.project;
  return <div className="space-y-7"><Link href={`/portal/projects/${id}`} className="text-sm font-semibold text-accent">Back to project</Link><header><p className="text-xs font-semibold uppercase tracking-[0.14em] text-accent">Delivery review</p><h1 className="mt-2 break-words font-serif text-4xl text-navy">Review {project.title}</h1><p className="mt-3 max-w-2xl text-sm leading-7 text-gray">Review the delivery before preparing approval or requesting changes. Completion requires a recorded client decision.</p></header>{project.update&&<section className="rounded-2xl border border-line bg-white p-5"><h2 className="text-sm font-semibold text-navy">Update from Meridian</h2><p className="mt-3 whitespace-pre-wrap text-sm leading-7 text-gray">{project.update}</p></section>}{project.canReview?<DeliveryReviewPreparation projectId={id}/>:<PortalWorkspaceState title="Delivery review is not open" description="This project is not currently marked ready for client review. You can prepare a support question while delivery continues." href={`/portal/support/new?project=${id}`} label="Prepare a project question"/>}</div>;
}
