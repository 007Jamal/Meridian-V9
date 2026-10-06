import Link from "next/link";
import ProjectCard from "@/components/portal/ProjectCard";
import { getPortalProjects } from "@/lib/portal-data";

export default async function ProjectsPage() {
  const projects = await getPortalProjects();
  return <div className="space-y-7">
    <section className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between"><div><p className="text-xs font-semibold uppercase tracking-[0.14em] text-accent">Your work</p><h1 className="mt-1 font-serif text-4xl text-navy">Projects</h1><p className="mt-2 max-w-xl text-sm leading-6 text-gray">Track progress, see what needs your attention and open each project for the full picture.</p></div><Link href="/contact" className="inline-flex min-h-10 items-center justify-center rounded-xl bg-navy px-4 text-xs font-semibold text-white hover:bg-accent">Start a new project</Link></section>
    {projects.length ? <div className="grid gap-3">{projects.map((project) => <ProjectCard key={project.id} project={project}/>)}</div> : <div className="rounded-2xl border border-dashed border-line bg-white p-8"><h2 className="font-serif text-2xl text-navy">Nothing here yet.</h2><p className="mt-2 max-w-lg text-sm leading-6 text-gray">Your activated Meridian projects will appear here. If you’re ready to start something new, send us an enquiry.</p></div>}
  </div>;
}
