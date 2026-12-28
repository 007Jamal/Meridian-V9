import Link from "next/link";
import ProjectCard from "@/components/portal/ProjectCard";
import { loadClientProjectPreviews } from "@/lib/portal-overview-data";
import { portalPage } from "@/lib/portal-workspace-policy";
import PortalPagination from "@/components/portal/PortalPagination";
import PortalWorkspaceState from "@/components/portal/PortalWorkspaceState";

export default async function ProjectsPage({ searchParams }: { searchParams: Promise<{ page?: string | string[] }> }) {
  const page = portalPage((await searchParams).page), result = await loadClientProjectPreviews(page);
  return <div className="space-y-7">
    <section className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between"><div><p className="text-xs font-semibold uppercase tracking-[0.14em] text-accent">Your work</p><h1 className="mt-1 font-serif text-4xl text-navy">Projects</h1><p className="mt-2 max-w-xl text-sm leading-6 text-gray">Track progress, see what needs your attention and open each project for the full picture.</p></div><Link href="/contact" className="inline-flex min-h-10 items-center justify-center rounded-xl bg-navy px-4 text-xs font-semibold text-white hover:bg-accent">Start a new project</Link></section>
    {!result.ok ? <PortalWorkspaceState error title="Projects unavailable" description="We could not verify and load your projects. Please try again." href={`/portal/projects?page=${page}`} label="Try again"/> : <>{result.rows.length ? <section aria-label="Your projects" className="grid gap-3">{result.rows.map(project => <ProjectCard key={project.id} project={project}/>)}</section> : <PortalWorkspaceState title="No projects on this page" description="Projects shared with your account or active organization will appear here."/>}<PortalPagination page={page} hasMore={result.hasMore} base="/portal/projects" label="Project pages"/></>}
  </div>;
}
