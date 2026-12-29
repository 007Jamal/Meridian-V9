import { notFound } from "next/navigation";
import Link from "next/link";
import StatusBadge from "@/components/portal/StatusBadge";
import PortalWorkspaceState from "@/components/portal/PortalWorkspaceState";
import { ArrowLeftIcon, CheckIcon, FileIcon, MessageIcon } from "@/components/portal/icons";
import { getPortalProject } from "@/lib/portal-data";
import { isUuid } from "@/lib/client-commercial-policy";

function isComplete(status: string) {
  return ["completed", "done"].includes(status.toLowerCase());
}

function displayDate(value: string) {
  const date = new Date(`${value}T00:00:00`);
  return Number.isFinite(date.getTime()) ? new Intl.DateTimeFormat("en", { month: "short", day: "numeric", year: "numeric" }).format(date) : "Date unavailable";
}

export default async function ProjectDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!isUuid(id)) notFound();
  const result = await getPortalProject(id);
  if (!result.ok) {
    if (result.status === 404) notFound();
    return <PortalWorkspaceState error title="Project unavailable" description="We could not verify your access and load this project. Please try again." href="/portal/projects" label="Back to projects"/>;
  }
  const project = result.project;

  return <div className="space-y-6">
    <Link href="/portal/projects" className="inline-flex items-center gap-2 text-xs font-semibold text-gray hover:text-navy"><ArrowLeftIcon size={15}/> Back to projects</Link>
    <section className="rounded-[24px] border border-line bg-white p-5 sm:p-7">
      <div className="flex flex-col gap-5 lg:flex-row lg:items-start lg:justify-between"><div><div className="flex flex-wrap items-center gap-2"><h1 className="font-serif text-3xl leading-tight text-navy sm:text-4xl">{project.title}</h1><StatusBadge status={project.status}/></div><p className="mt-2 text-sm text-gray">{project.serviceType || "Meridian project"}</p></div><div className="flex flex-wrap items-center gap-2"><Link href={`/portal/messages?project=${project.id}`} className="inline-flex min-h-10 items-center gap-2 rounded-xl border border-line px-4 text-xs font-semibold text-navy hover:bg-pale"><MessageIcon size={15}/> Message Meridian</Link><Link href="/portal/documents" className="inline-flex min-h-10 items-center gap-2 rounded-xl bg-navy px-4 text-xs font-semibold text-white hover:bg-accent"><FileIcon size={15}/> Documents</Link><Link href="/portal/meetings" className="inline-flex min-h-10 items-center gap-2 rounded-xl border border-line px-4 text-xs font-semibold text-navy hover:bg-pale">Calls & minutes</Link></div></div>
      <div className="mt-7 grid gap-6 lg:grid-cols-[minmax(0,1fr)_280px]">
        <div><p className="text-xs font-semibold uppercase tracking-[0.14em] text-accent">Project overview</p><p className="mt-2 max-w-2xl text-sm leading-6 text-gray">{project.clientStatusMessage || "Your Meridian team is managing this project through the delivery workflow shown below."}</p><div className="mt-6">{project.progress === null ? <p className="text-sm text-gray">Delivery progress is not available yet.</p> : <><div className="mb-2 flex justify-between text-xs font-semibold"><span className="text-gray">Overall progress</span><span className="text-navy">{project.progress}%</span></div><div className="h-2 overflow-hidden rounded-full bg-pale"><div className="h-full rounded-full bg-accent" style={{ width: `${project.progress}%` }}/></div></>}</div></div>
        <aside className="rounded-2xl bg-pale p-5"><p className="text-xs font-semibold uppercase tracking-[0.12em] text-accent">Next visible milestone</p>{project.deliveryAvailable ? <>{project.milestones.find(milestone => !isComplete(milestone.status)) ? <><p className="mt-2 text-sm font-semibold text-navy">{project.milestones.find(milestone => !isComplete(milestone.status))?.title}</p>{project.dueDate ? <p className="mt-3 text-xs text-gray">Due {displayDate(project.dueDate)}</p> : <p className="mt-3 text-xs text-gray">No due date recorded.</p>}</> : <p className="mt-2 text-sm text-gray">No upcoming client-visible milestone is recorded.</p>}</> : <p className="mt-2 text-sm text-gray">Milestone information is temporarily unavailable.</p>}</aside>
      </div>
    </section>

    {!project.updatesAvailable ? <PortalWorkspaceState error title="Project updates unavailable" description="We could not verify the client-visible update history. No partial update list is shown."/> : <section aria-label="Client-visible project updates" className="rounded-[24px] border border-line bg-white p-5 sm:p-7"><div className="mb-5"><p className="text-xs font-semibold uppercase tracking-[0.14em] text-accent">Project communication</p><h2 className="mt-1 font-serif text-2xl text-navy">Latest updates</h2><p className="mt-2 text-sm leading-6 text-gray">Updates explicitly shared with your project account. Internal delivery notes are not included.</p></div>{project.updates.length ? <ol className="divide-y divide-line">{project.updates.map(update=><li key={update.id} className="py-4 first:pt-0 last:pb-0"><div className="flex flex-wrap items-baseline justify-between gap-2"><h3 className="font-semibold text-navy">{update.title}</h3><time dateTime={update.createdAt} className="text-xs text-gray">{new Intl.DateTimeFormat("en", { dateStyle:"medium", timeZone:"UTC" }).format(new Date(update.createdAt))}</time></div><p className="mt-2 whitespace-pre-wrap break-words text-sm leading-7 text-gray">{update.body}</p></li>)}</ol> : <p className="rounded-xl border border-dashed border-line p-5 text-sm text-gray">No client-visible project updates have been recorded yet.</p>}</section>}

    <nav aria-label="Project next steps" className="flex flex-wrap gap-3 text-sm font-semibold text-accent"><Link href={`/portal/projects/${id}/review`} className="rounded-xl border border-line bg-white px-4 py-3">Review delivery</Link><Link href={`/portal/projects/${id}/change-request`} className="rounded-xl border border-line bg-white px-4 py-3">Request a project change</Link><Link href={`/portal/support/new?project=${id}`} className="rounded-xl border border-line bg-white px-4 py-3">Prepare a project question</Link></nav>
    {!project.deliveryAvailable ? <PortalWorkspaceState error title="Delivery details unavailable" description="We could not verify the complete client-visible milestone and task list. No partial delivery list is shown."/> : <section className="rounded-[24px] border border-line bg-white p-5 sm:p-7"><div className="mb-6"><p className="text-xs font-semibold uppercase tracking-[0.14em] text-accent">Delivery</p><h2 className="mt-1 font-serif text-2xl text-navy">Milestones & tasks</h2><p className="mt-2 text-sm leading-6 text-gray">Milestones show the major phases of your project. Tasks underneath show work explicitly marked client-visible.</p></div>
      {project.milestones.length ? <div className="space-y-4">{project.milestones.map(milestone => <article key={milestone.id} className="rounded-2xl border border-line p-4 sm:p-5"><div className="flex items-start gap-3"><span className={`mt-0.5 grid h-8 w-8 shrink-0 place-items-center rounded-full ${isComplete(milestone.status) ? "bg-[#eaf7f0] text-[#16734a]" : "bg-pale text-accent"}`}>{isComplete(milestone.status) ? <CheckIcon size={15}/> : <span className="text-xs font-semibold">{milestone.orderIndex + 1}</span>}</span><div className="min-w-0 flex-1"><div className="flex flex-wrap items-center justify-between gap-2"><h3 className="font-semibold text-navy">{milestone.title}</h3><StatusBadge status={milestone.status}/></div>{milestone.description ? <p className="mt-1 text-xs leading-5 text-gray">{milestone.description}</p> : null}{milestone.dueDate ? <p className="mt-2 text-[11px] text-gray">Due {displayDate(milestone.dueDate)}</p> : null}
          {milestone.tasks.length ? <div className="mt-4 space-y-2">{milestone.tasks.map(task => <div key={task.id} className="flex items-start gap-3 rounded-xl bg-[#fafbfd] px-3 py-3"><span className={`mt-0.5 h-4 w-4 shrink-0 rounded-full border ${isComplete(task.status) ? "border-accent bg-accent" : "border-line bg-white"}`}/> <div className="min-w-0 flex-1"><p className={`text-xs font-medium ${isComplete(task.status) ? "text-gray line-through" : "text-navy"}`}>{task.title}</p>{task.description ? <p className="mt-1 text-[11px] leading-5 text-gray">{task.description}</p> : null}</div></div>)}</div> : <p className="mt-4 text-xs text-gray">No client-visible tasks are recorded for this milestone.</p>}
        </div></div></article>)}</div> : <div className="rounded-2xl border border-dashed border-line p-7 text-sm text-gray">No client-visible milestones are recorded yet.</div>}
    </section>}
  </div>;
}
