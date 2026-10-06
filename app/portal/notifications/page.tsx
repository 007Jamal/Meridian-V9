import Link from "next/link";
import { getPortalNotifications } from "@/lib/portal-data";

export default async function NotificationsPage() {
  const notifications = await getPortalNotifications();
  return <div className="space-y-7">
    <section><p className="text-xs font-semibold uppercase tracking-[0.14em] text-accent">Account activity</p><h1 className="mt-1 font-serif text-4xl text-navy">Notifications</h1><p className="mt-2 max-w-xl text-sm leading-6 text-gray">Important updates about your projects, documents, payments and next actions.</p></section>
    <section className="overflow-hidden rounded-2xl border border-line bg-white">
      {notifications.length ? <div className="divide-y divide-line">{notifications.map((notification) => { const content = <article className={`p-4 sm:p-5 ${notification.read_at ? "" : "bg-pale/40"}`}><div className="flex gap-3"><span className={`mt-1 h-2 w-2 shrink-0 rounded-full ${notification.read_at ? "bg-line" : "bg-accent"}`} /><div className="min-w-0 flex-1"><div className="flex flex-wrap items-start justify-between gap-2"><p className="text-sm font-semibold text-navy">{notification.title}</p><time className="text-[10px] text-gray">{new Intl.DateTimeFormat("en", { month: "short", day: "numeric", year: "numeric" }).format(new Date(notification.created_at))}</time></div><p className="mt-1 text-xs leading-5 text-gray">{notification.body}</p>{notification.action_url ? <Link href={notification.action_url} className="mt-3 inline-flex text-[11px] font-semibold text-accent hover:underline">Open update</Link> : null}</div></div></article>; return <div key={notification.id}>{content}</div>; })}</div> : <div className="p-8"><h2 className="font-serif text-2xl text-navy">You’re all caught up.</h2><p className="mt-2 max-w-lg text-sm leading-6 text-gray">New Meridian updates will appear here when there’s something that needs your attention.</p></div>}
    </section>
  </div>;
}
