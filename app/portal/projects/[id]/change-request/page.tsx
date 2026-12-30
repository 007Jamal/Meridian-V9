import Link from "next/link";
import { notFound } from "next/navigation";
import PortalWorkspaceState from "@/components/portal/PortalWorkspaceState";
import ChangeRequestPreparation from "@/components/portal/ChangeRequestPreparation";
import { getPortalProject } from "@/lib/portal-data";
import { isUuid } from "@/lib/client-commercial-policy";

export default async function ProjectChangeRequestPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!isUuid(id)) notFound();
  const result = await getPortalProject(id);
  if (!result.ok) {
    if (result.status === 404) notFound();
    return <PortalWorkspaceState error title="Change request unavailable" description="We could not verify access to this project. Please return to your project list and try again." href="/portal/projects" label="Back to projects"/>;
  }
  return <div className="space-y-7"><Link href={`/portal/projects/${id}`} className="text-sm font-semibold text-accent">Back to project</Link><header><p className="text-xs font-semibold uppercase tracking-[0.14em] text-accent">Project changes</p><h1 className="mt-2 break-words font-serif text-4xl text-navy">Request a change</h1><p className="mt-3 max-w-2xl text-sm leading-7 text-gray">Project: {result.project.title}. Review your request before discussing its effect on delivery.</p></header><ChangeRequestPreparation projectTitle={result.project.title}/></div>;
}
