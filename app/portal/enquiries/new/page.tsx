import {redirect} from "next/navigation";
import RequestPreparation from "@/components/portal/RequestPreparation";
import {getPortalAccess} from "@/lib/portal-access";
export default async function NewEnquiryPage(){
  const access=await getPortalAccess();if(!access.allowed||!access.user)redirect("/login?next=/portal/enquiries/new");
  return <div className="space-y-7"><header><p className="text-xs font-semibold uppercase tracking-[0.14em] text-accent">New work</p><h1 className="mt-2 font-serif text-4xl text-navy">Prepare an enquiry</h1><p className="mt-3 max-w-2xl text-sm leading-7 text-gray">Tell Meridian what you need. Preparing a new request does not create a project or change an existing agreement.</p></header><RequestPreparation kind="enquiry" name={access.profile?.full_name||"your account"}/></div>;
}
