import Link from "next/link";
import { loadClientNotifications } from "@/lib/portal-communication-data";
import { notificationView } from "@/lib/portal-communication-policy";
import { portalPage } from "@/lib/portal-workspace-policy";
import { portalDate } from "@/lib/portal-workspace-data";
import PortalWorkspaceState from "@/components/portal/PortalWorkspaceState";

export default async function NotificationsPage({ searchParams }: { searchParams: Promise<{ page?: string | string[]; view?: string | string[] }> }) {
  const params = await searchParams, page = portalPage(params.page), view = notificationView(params.view), result = await loadClientNotifications(page, view);
  const query = `view=${view}`;
  return <div className="space-y-7">
    <section><p className="text-xs font-semibold uppercase tracking-[0.14em] text-accent">Account activity</p><h1 className="mt-1 font-serif text-4xl text-navy">Notifications</h1><p className="mt-2 max-w-xl text-sm leading-6 text-gray">Important updates about your projects, documents, payments and next actions.</p></section>
    <nav aria-label="Notification filters" className="flex flex-wrap gap-3 text-sm font-semibold"><Link href="/portal/notifications" aria-current={view === "all" ? "page" : undefined} className={`rounded-xl border border-line px-4 py-2 ${view === "all" ? "bg-navy text-white" : "bg-white text-navy"}`}>All updates</Link><Link href="/portal/notifications?view=unread" aria-current={view === "unread" ? "page" : undefined} className={`rounded-xl border border-line px-4 py-2 ${view === "unread" ? "bg-navy text-white" : "bg-white text-navy"}`}>Unread updates</Link></nav>
    {!result.ok ? <PortalWorkspaceState error title="Notifications unavailable" description="We could not load your account updates. Please try again." href={`/portal/notifications?${query}&page=${page}`} label="Try again"/> : <>
      {result.rows.length ? <section aria-label="Account updates" className="divide-y divide-line overflow-hidden rounded-2xl border border-line bg-white">{result.rows.map(notification => <Link key={notification.id} href={`/portal/notifications/${notification.id}`} className={`block p-5 hover:bg-pale sm:p-6 ${notification.read ? "" : "bg-pale/40"}`}><div className="flex flex-col gap-2 sm:flex-row sm:items-start sm:justify-between"><h2 className="break-words text-sm font-semibold text-navy">{notification.title}</h2><span className="shrink-0 text-xs text-gray">{notification.read ? "Read" : "Unread"} · {notification.priority}</span></div><p className="mt-3 line-clamp-2 break-words text-sm leading-7 text-gray">{notification.body}</p><p className="mt-3 text-xs text-gray">{portalDate(notification.createdAt)}</p></Link>)}</section> : <PortalWorkspaceState title={view === "unread" ? "No unread updates on this page" : "No updates on this page"} description="Account notifications will appear here when Meridian shares an update."/>}
      <nav aria-label="Notification pages" className="flex items-center justify-between gap-3 text-sm text-navy">{page > 1 ? <Link href={`/portal/notifications?${query}&page=${page - 1}`} className="font-semibold text-accent">Previous</Link> : <span/>}<span>Page {page}</span>{result.hasMore ? <Link href={`/portal/notifications?${query}&page=${page + 1}`} className="font-semibold text-accent">Next</Link> : <span/>}</nav>
    </>}
    <p className="text-xs leading-6 text-gray">Opening an update does not mark it read. Read and dismissal controls will be available separately.</p>
    <nav aria-label="Notification workspaces" className="flex flex-wrap gap-4 text-sm font-semibold text-accent"><Link href="/portal/profile/preferences">Notification preferences</Link><Link href="/portal/messages">Conversations</Link><Link href="/portal/support">Support requests</Link></nav>
  </div>;
}
