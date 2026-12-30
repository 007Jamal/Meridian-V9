import Link from "next/link";
import AdminShell from "@/components/admin/AdminShell";
import CommercialNav from "@/components/admin/CommercialNav";
import ProjectTemplatePreparation from "@/components/admin/ProjectTemplatePreparation";
import WorkspaceState from "@/components/admin/WorkspaceState";
import { workspaceAccess } from "@/lib/admin-structure-data";

export default async function ProjectTemplatesPage() {
  const access = await workspaceAccess("projects.view", "projects.manage");
  if (!access.canRead) return <AdminShell title="Delivery templates"><WorkspaceState title="Permission required" description="Project viewing and management permission is required for delivery template preparation."/></AdminShell>;
  return <AdminShell title="Delivery templates"><CommercialNav current="projects"/><div className="space-y-6"><Link href="/admin/projects" className="text-sm font-semibold text-accent">Back to projects</Link><header><p className="text-xs font-semibold uppercase tracking-[0.14em] text-accent">Delivery planning</p><h1 className="mt-2 font-serif text-4xl">Project delivery templates</h1><p className="mt-3 max-w-3xl text-sm leading-7 text-gray">Prepare repeatable milestone and task outlines with team-role coverage and explicit client visibility guidance.</p></header>{access.canManage ? <ProjectTemplatePreparation/> : <WorkspaceState title="Project management permission required" description="You can view project workspaces, but project management permission is required to prepare a delivery template."/>}</div></AdminShell>;
}
