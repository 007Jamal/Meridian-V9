import Link from "next/link";
import ProjectCard from "@/components/portal/ProjectCard";
import { ArrowRightIcon, CheckIcon, ClockIcon, FileIcon, MessageIcon, ReceiptIcon, FolderIcon } from "@/components/portal/icons";
import { getPortalIdentity, getPortalProjects } from "@/lib/portal-data";

export default async function PortalDashboard() {
  const [identity, projects] = await Promise.all([getPortalIdentity(), getPortalProjects()]);
  const activeProjects = projects.filter((project) => !["Completed", "Cancelled"].includes(project.status)).length;
  const inProgress = projects.filter((project) => project.status === "In Progress").length;
  const averageProgress = projects.length ? Math.round(projects.reduce((sum, project) => sum + project.progress, 0) / projects.length) : 0;

  return <div className="space-y-7">
    <section className="relative overflow-hidden rounded-[24px] border border-line bg-white p-5 sm:p-7 lg:p-8">
      <div className="absolute right-[-10%] top-[-55%] h-[350px] w-[65%] rounded-full bg-[radial-gradient(circle_at_center,_#dbeafe_0,_transparent_65%)]" aria-hidden="true" />
      <div className="relative max-w-2xl">
        <p className="text-xs font-semibold uppercase tracking-[0.15em] text-accent">Overview</p>
        <h1 className="mt-2 font-serif text-[34px] leading-[1.05] text-navy sm:text-[42px]">Good to see you{identity?.name ? `, ${identity.name.split(" ")[0]}` : ""}.</h1>
        <p className="mt-3 max-w-xl text-sm leading-6 text-gray sm:text-[15px]">Here’s what’s happening with your Meridian projects. We’ll keep the important things visible and the rest within reach.</p>
      </div>
    </section>

    <section className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
      {[
        ["Active projects", String(activeProjects), "Across your account", FolderIcon],
        ["In progress", String(inProgress), `${averageProgress}% average progress`, ClockIcon],
        ["Pending actions", projects.filter((project) => Boolean(project.nextAction)).length ? "Review" : "None", "Next steps from Meridian", CheckIcon],
        ["Notifications", String(identity?.unreadNotifications ?? 0), "Unread updates", ReceiptIcon],
      ].map(([label, value, note, Icon]) => {
        const I = Icon as typeof FolderIcon;
        return <div key={label as string} className="rounded-2xl border border-line bg-white p-4 sm:p-5"><div className="flex items-start justify-between"><div><p className="text-xs text-gray">{label as string}</p><p className="mt-1.5 text-xl font-semibold tracking-tight text-navy">{value as string}</p></div><span className="grid h-9 w-9 place-items-center rounded-xl bg-pale text-accent"><I size={17}/></span></div><p className="mt-3 text-[11px] text-gray">{note as string}</p></div>;
      })}
    </section>

    <div className="grid gap-7 xl:grid-cols-[minmax(0,1.45fr)_minmax(310px,.75fr)]">
      <section>
        <div className="mb-4 flex items-end justify-between gap-4"><div><p className="text-xs font-semibold uppercase tracking-[0.14em] text-accent">Your work</p><h2 className="mt-1 font-serif text-2xl text-navy">Projects</h2></div><Link href="/portal/projects" className="inline-flex items-center gap-1 text-xs font-semibold text-navy">View all <ArrowRightIcon size={14}/></Link></div>
        {projects.length ? <div className="space-y-3">{projects.slice(0, 3).map((project) => <ProjectCard key={project.id} project={project}/>)}</div> : <div className="rounded-2xl border border-dashed border-line bg-white p-7"><p className="font-serif text-2xl text-navy">No projects yet.</p><p className="mt-2 max-w-md text-sm leading-6 text-gray">When a Meridian project is activated for your account, it will appear here with its progress, milestones and next steps.</p><Link href="/contact" className="mt-5 inline-flex min-h-10 items-center rounded-xl bg-navy px-4 text-xs font-semibold text-white">Start a project</Link></div>}
      </section>

      <section>
        <div className="mb-4"><p className="text-xs font-semibold uppercase tracking-[0.14em] text-accent">Account activity</p><h2 className="mt-1 font-serif text-2xl text-navy">Recent activity</h2></div>
        <div className="rounded-2xl border border-line bg-white p-4 sm:p-5">
          <div className="space-y-0">
            {projects.length ? projects.slice(0, 4).map((project, index) => <div key={project.id} className={`flex gap-3 py-4 ${index ? "border-t border-line" : ""}`}><span className="mt-0.5 grid h-8 w-8 shrink-0 place-items-center rounded-full bg-pale text-accent"><MessageIcon size={15}/></span><div className="min-w-0 flex-1"><p className="text-xs font-semibold text-navy">{project.title}</p><p className="mt-0.5 text-[11px] text-gray">{project.statusMessage || project.nextAction || "Project workspace updated"}</p><p className="mt-1 text-[10px] text-gray/70">Current status: {project.status}</p></div></div>) : <div className="py-5 text-sm text-gray">Your latest Meridian updates will appear here.</div>}
          </div>
        </div>
      </section>
    </div>
  </div>;
}
