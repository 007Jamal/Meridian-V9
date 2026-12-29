import Link from "next/link";
import { getPortalAccess } from "@/lib/portal-access";
import { loadClientProjectPreviews, loadUnreadNotificationCount } from "@/lib/portal-overview-data";
import { loadClientNotifications } from "@/lib/portal-communication-data";
import ProjectCard from "@/components/portal/ProjectCard";
import PortalWorkspaceState from "@/components/portal/PortalWorkspaceState";
import { portalDate } from "@/lib/portal-workspace-data";
import { ArrowRightIcon, FileIcon, MessageIcon, ReceiptIcon, UserIcon } from "@/components/portal/icons";

const destinations = [
  { title: "Enquiries", description: "Review requests and shared updates", href: "/portal/enquiries", Icon: FileIcon, label: "Your enquiries" },
  { title: "Proposals & agreements", description: "Review scope and commercial documents", href: "/portal/proposals", Icon: FileIcon, label: "Proposals and agreements" },
  { title: "Invoices & payments", description: "Review billing and receipts", href: "/portal/payments", Icon: ReceiptIcon, label: "Payments and receipts" },
  { title: "Support", description: "Keep questions connected to your projects", href: "/portal/support", Icon: MessageIcon, label: "Support and conversations" },
];

export default async function PortalDashboard() {
  const [access, projects, updates, unread] = await Promise.all([
    getPortalAccess(),
    loadClientProjectPreviews(1, 6),
    loadClientNotifications(1),
    loadUnreadNotificationCount(),
  ]);
  const first = access.profile?.full_name?.trim().split(/\s+/)[0];

  return (
    <div className="space-y-8 sm:space-y-10">
      <header className="portal-welcome relative overflow-hidden rounded-[1.75rem] border border-line p-6 sm:p-9 lg:p-10">
        <div aria-hidden="true" className="pointer-events-none absolute -right-16 -top-24 h-64 w-64 rounded-full bg-accent/[0.07] blur-3xl" />
        <div className="relative max-w-3xl">
          <p className="inline-flex items-center gap-2 rounded-full border border-accent/15 bg-accent/[0.06] px-3 py-1.5 text-[10px] font-semibold uppercase tracking-[0.16em] text-accent">
            <span className="h-1.5 w-1.5 rounded-full bg-accent" /> Meridian client workspace
          </p>
          <h1 className="mt-5 font-serif text-3xl leading-tight text-navy sm:text-4xl lg:text-[2.75rem]">Good to see you{first ? `, ${first}` : ""}.</h1>
          <p className="mt-3 max-w-2xl text-sm leading-7 text-gray sm:text-base">Keep your projects, commercial documents and conversations together in one place.</p>
          <div className="mt-6 flex flex-wrap gap-3">
            <Link href="/portal/projects" className="inline-flex min-h-11 items-center gap-2 rounded-xl bg-navy px-4 py-2.5 text-sm font-semibold text-white transition hover:opacity-90">Explore projects <ArrowRightIcon size={16} /></Link>
            <Link href="/portal/support" className="inline-flex min-h-11 items-center gap-2 rounded-xl border border-line bg-white/70 px-4 py-2.5 text-sm font-semibold text-navy transition hover:bg-white">Contact support</Link>
          </div>
        </div>
      </header>

      <section aria-labelledby="workspace-shortcuts">
        <div className="mb-4 flex items-end justify-between gap-4">
          <div><p className="text-[10px] font-semibold uppercase tracking-[0.16em] text-gray">Workspace</p><h2 id="workspace-shortcuts" className="mt-1 font-serif text-2xl text-navy">Where would you like to go?</h2></div>
          <Link href="/portal/profile" aria-label="Open profile and preferences" className="hidden items-center gap-2 text-xs font-semibold text-accent sm:inline-flex"><UserIcon size={15} /> Account</Link>
        </div>
        <nav aria-label="Portal next steps" className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
          {destinations.map(({ title, description, href, Icon, label }) => (
            <Link key={href} href={href} aria-label={label} className="group rounded-2xl border border-line bg-white p-4 transition duration-200 hover:-translate-y-0.5 hover:border-accent/30 hover:shadow-[0_14px_35px_rgba(20,43,79,0.07)] sm:p-5">
              <span className="grid h-10 w-10 place-items-center rounded-xl bg-pale text-accent transition group-hover:bg-accent group-hover:text-white"><Icon size={18} /></span>
              <div className="mt-4 flex items-center justify-between gap-3"><h3 className="text-sm font-semibold text-navy">{title}</h3><ArrowRightIcon className="shrink-0 text-gray transition group-hover:translate-x-0.5 group-hover:text-accent" size={16} /></div>
              <p className="mt-2 text-xs leading-5 text-gray">{description}</p>
            </Link>
          ))}
        </nav>
      </section>

      <div className="grid gap-8 xl:grid-cols-[minmax(0,1.35fr)_minmax(300px,0.9fr)]">
        <section aria-labelledby="recent-projects">
          <div className="mb-4 flex flex-wrap items-end justify-between gap-3"><div><p className="text-[10px] font-semibold uppercase tracking-[0.16em] text-gray">Delivery</p><h2 id="recent-projects" className="mt-1 font-serif text-2xl text-navy">Recent projects</h2></div><Link href="/portal/projects" className="inline-flex items-center gap-1 text-sm font-semibold text-accent">View all <ArrowRightIcon size={15} /></Link></div>
          {!projects.ok ? <PortalWorkspaceState error title="Projects unavailable" description="We could not load your recent project summary. Other workspaces remain available." href="/portal/projects" label="Open projects" /> : projects.rows.length ? <><p className="mb-4 text-xs leading-6 text-gray">Milestone progress and due dates are available inside each project workspace.</p><div className="space-y-3">{projects.rows.map(project => <ProjectCard key={project.id} project={project} />)}</div></> : <PortalWorkspaceState title="No recent projects" description="Projects shared with your account or active organization will appear here." href="/portal/enquiries/new" label="Prepare an enquiry" />}
        </section>

        <section aria-labelledby="account-updates">
          <div className="mb-4 flex flex-wrap items-end justify-between gap-3"><div><p className="text-[10px] font-semibold uppercase tracking-[0.16em] text-gray">Activity</p><h2 id="account-updates" className="mt-1 font-serif text-2xl text-navy">Account updates</h2></div><Link href="/portal/notifications" className="inline-flex items-center gap-1 text-sm font-semibold text-accent">Notifications <ArrowRightIcon size={15} /></Link></div>
          <p className="mb-4 text-xs text-gray">Unread notifications: {unread === null ? "Unavailable" : unread}</p>
          {!updates.ok ? <PortalWorkspaceState error title="Updates unavailable" description="We could not load recent notifications. Please try the notification workspace again." href="/portal/notifications" label="Open notifications" /> : updates.rows.length ? <div className="divide-y divide-line overflow-hidden rounded-2xl border border-line bg-white">{updates.rows.slice(0, 5).map(update => <Link key={update.id} href={`/portal/notifications/${update.id}`} className="group block p-4 transition hover:bg-pale sm:p-5"><div className="flex items-start justify-between gap-3"><h3 className="break-words text-sm font-semibold text-navy">{update.title}</h3><span className={`mt-1 h-2 w-2 shrink-0 rounded-full ${update.read ? "bg-line" : "bg-accent"}`} aria-label={update.read ? "Read" : "Unread"} /></div><p className="mt-2 line-clamp-2 break-words text-xs leading-6 text-gray">{update.body}</p><p className="mt-3 text-[11px] text-gray">{portalDate(update.createdAt)} <span aria-hidden="true">·</span> {update.read ? "Read" : "Unread"}</p></Link>)}</div> : <PortalWorkspaceState title="No recent account updates" description="Notifications shared with your account will appear here." />}
        </section>
      </div>

      <nav aria-label="Account essentials" className="flex flex-wrap items-center gap-x-5 gap-y-3 border-t border-line pt-5 text-xs font-semibold text-gray"><span className="mr-1 text-[10px] font-semibold uppercase tracking-[0.16em]">More workspace</span><Link className="transition hover:text-accent" href="/portal/organizations">Organizations</Link><Link className="transition hover:text-accent" href="/portal/meetings">Meetings</Link><Link className="transition hover:text-accent" href="/portal/documents">Documents</Link><Link className="transition hover:text-accent" href="/portal/referrals">Referrals</Link><Link className="transition hover:text-accent" href="/portal/profile">Profile & preferences</Link></nav>
    </div>
  );
}
