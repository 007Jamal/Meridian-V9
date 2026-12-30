import Link from "next/link";
import type { PortalProject } from "@/lib/portal-data";
import StatusBadge from "./StatusBadge";
import { ArrowRightIcon } from "./icons";

export type Project = PortalProject;

export default function ProjectCard({ project }: { project: Project }) {
  return (
    <Link href={`/portal/projects/${project.id}`} className="group block rounded-2xl border border-line bg-white p-4 transition hover:-translate-y-0.5 hover:border-accent/40 hover:shadow-[0_14px_35px_rgba(20,43,79,0.08)] sm:p-5">
      <div className="flex items-start gap-4">
        <div className={`hidden h-14 w-14 shrink-0 rounded-xl bg-gradient-to-br ${project.accent} sm:block`} aria-hidden="true" />
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <h3 className="font-serif text-xl text-navy">{project.title}</h3>
            <StatusBadge status={project.status} />
          </div>
          <p className="mt-1 text-xs text-gray">{project.serviceType || "Meridian project"}</p>
          <p className="mt-3 max-w-2xl text-sm leading-6 text-gray">{project.summary}</p>
        </div>
        <ArrowRightIcon className="mt-1 hidden text-gray transition group-hover:translate-x-0.5 group-hover:text-navy sm:block" size={18}/>
      </div>
      <div className="mt-5 grid gap-4 border-t border-line pt-4 sm:grid-cols-[1fr_auto] sm:items-center">
        {project.progress !== null ? <div>
          <div className="mb-2 flex justify-between text-[11px] font-medium"><span className="text-gray">Project progress</span><span className="text-navy">{project.progress}%</span></div>
          <div className="h-1.5 overflow-hidden rounded-full bg-pale"><div className="h-full rounded-full bg-accent" style={{ width: `${project.progress}%` }} /></div>
        </div> : <p className="text-xs leading-6 text-gray">View milestone progress and due dates in the project workspace.</p>}
        {project.progress !== null && (project.dueDate && Number.isFinite(Date.parse(project.dueDate)) ? <p className="text-xs text-gray">Due {new Intl.DateTimeFormat("en", { month: "short", day: "numeric", year: "numeric" }).format(new Date(project.dueDate))}</p> : <p className="text-xs text-gray">No due date yet</p>)}
      </div>
    </Link>
  );
}
