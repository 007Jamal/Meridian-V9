import {notFound,redirect} from "next/navigation";
import RequestPreparation from "@/components/portal/RequestPreparation";
import PortalWorkspaceState from "@/components/portal/PortalWorkspaceState";
import {getPortalAccess} from "@/lib/portal-access";
import {loadDeliveryReview} from "@/lib/portal-workspace-data";
import {isUuid} from "@/lib/client-commercial-policy";
export default async function NewSupportPage({searchParams}:{searchParams:Promise<{project?:string|string[];topic?:string|string[]}>}){
  const access=await getPortalAccess();if(!access.allowed||!access.user)redirect("/login?next=/portal/support/new");
  const query=await searchParams, project=query.project;let projectTitle:string|undefined;
  if(project!==undefined){if(!isUuid(project))notFound();const context=await loadDeliveryReview(project);if(!context.ok){if(context.status===404)notFound();return <PortalWorkspaceState error title="Project context unavailable" description="We could not verify the project for this support request."/>;}projectTitle=context.project.title;}
  const initialSubject=query.topic==="ai_assistance"?"AI assistance":query.topic==="payment"?"Payment question":query.topic==="referral"?"Referral program question":"";
  return <div className="space-y-7"><header><p className="text-xs font-semibold uppercase tracking-[0.14em] text-accent">Meridian support</p><h1 className="mt-2 font-serif text-4xl text-navy">Prepare a support request</h1><p className="mt-3 max-w-2xl text-sm leading-7 text-gray">Describe what you need help with. Meridian will coordinate the appropriate team.</p></header><RequestPreparation kind="support" name={access.profile?.full_name||"your account"} projectTitle={projectTitle} initialSubject={initialSubject}/></div>;
}
