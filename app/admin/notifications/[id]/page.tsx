import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import AdminShell from "@/components/admin/AdminShell";
import OperationsNav from "@/components/admin/OperationsNav";
import WorkspaceState from "@/components/admin/WorkspaceState";
import { isUuid } from "@/lib/client-commercial-policy";
import { loadAdminNotification, operationsAccess } from "@/lib/admin-operations-data";
import { workspaceDate } from "@/lib/admin-structure-data";

export default async function AdminNotificationPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!isUuid(id)) notFound();
  const [access, result] = await Promise.all([operationsAccess("notifications.manage"), loadAdminNotification(id)]);
  if (!access.allowed) redirect("/login?next=/admin/notifications");
  if (!result.ok) {
    if (result.status === 404) notFound();
    return <AdminShell title="Notification"><OperationsNav/><WorkspaceState error title="Notification unavailable" description="We could not verify and load this notification."/></AdminShell>;
  }
  const record = result.record;
  return <AdminShell title="Notification"><OperationsNav/><div className="space-y-6">
    <Link href="/admin/notifications" className="text-sm font-semibold text-accent">Back to notifications</Link>
    <header><p className="text-xs font-semibold uppercase tracking-[0.14em] text-accent">Recorded notification</p><h1 className="mt-2 break-words font-serif text-4xl">{record.title}</h1><p className="mt-3 text-sm text-gray">{record.type} · {record.priority}</p></header>
    <section className="rounded-2xl border border-line bg-white p-5 sm:p-7"><h2 className="font-serif text-2xl">Message</h2><p className="mt-4 whitespace-pre-wrap break-words text-sm leading-7">{record.body}</p></section>
    <section className="rounded-2xl border border-line bg-white p-5 sm:p-7"><h2 className="font-serif text-2xl">Recipient and state</h2><dl className="mt-5 grid gap-4 text-sm sm:grid-cols-2"><div><dt className="font-semibold">Recipient record</dt><dd className="mt-1 break-all text-gray">{record.recipientId}</dd></div><div><dt className="font-semibold">Created</dt><dd className="mt-1 text-gray">{workspaceDate(record.createdAt)}</dd></div><div><dt className="font-semibold">Read</dt><dd className="mt-1 text-gray">{record.readAt ? workspaceDate(record.readAt) : "Not marked read"}</dd></div><div><dt className="font-semibold">Dismissed</dt><dd className="mt-1 text-gray">{record.dismissedAt ? workspaceDate(record.dismissedAt) : "Not dismissed"}</dd></div></dl></section>
    <p className="rounded-2xl border border-amber-300 bg-amber-50 p-5 text-sm leading-7">This record shows notification content and recipient state. It does not prove email or push delivery. Delivery attempts, provider responses and retry status are not part of this record view.</p>
  </div></AdminShell>;
}
