import {redirect} from "next/navigation";
import OperationsList from "@/components/admin/OperationsList";
import {loadAdminNotifications,operationsAccess} from "@/lib/admin-operations-data";
import {operationsPage} from "@/lib/admin-operations-policy";
import {notificationDispatchReadiness} from "@/lib/notification-dispatch-readiness";

export default async function NotificationsPage({searchParams}:{searchParams:Promise<{page?:string|string[]}>}){
  const page=operationsPage((await searchParams).page),access=await operationsAccess("notifications.manage");
  if(!access.allowed)redirect("/login?next=/admin/notifications");
  const [result,readiness]=await Promise.all([
    loadAdminNotifications(page),
    Promise.resolve(notificationDispatchReadiness({resendApiKey:process.env.RESEND_API_KEY,resendFromEmail:process.env.RESEND_FROM_EMAIL,contactFromEmail:process.env.CONTACT_FROM_EMAIL,dispatchSecret:process.env.NOTIFICATION_DISPATCH_SECRET})),
  ]);
  return <OperationsList title="Notifications" description="Review recorded notification content and recipient state. Delivery and recipient read actions remain in their dedicated workflows." base="/admin/notifications" page={page} error={!result.ok} rows={result.ok?result.rows.map(row=>({id:row.id,title:row.title,summary:row.body,meta:`${row.type} · ${row.priority} · ${row.readAt?"Read":"Unread"} · ${row.dismissedAt?"Dismissed":"Active"} · Recipient ${row.recipientId}`})):[]} hasMore={result.ok&&result.hasMore}>
    <section aria-label="Notification delivery readiness" className="rounded-2xl border border-amber-300 bg-amber-50 p-5"><h2 className="font-semibold text-navy">Email delivery readiness</h2><p className="mt-2 text-sm leading-6 text-gray">Configuration presence only. This page does not send a message or verify delivery.</p><dl className="mt-4 grid gap-3 text-sm sm:grid-cols-3"><div><dt className="text-xs text-gray">Resend API credential</dt><dd className="mt-1 font-semibold text-navy">{readiness.providerKeyConfigured?"Configured":"Not configured"}</dd></div><div><dt className="text-xs text-gray">Sender address binding</dt><dd className="mt-1 font-semibold text-navy">{readiness.senderAddressSource==="resend_from_email"?"RESEND_FROM_EMAIL configured":readiness.senderAddressSource==="contact_from_email"?"Using CONTACT_FROM_EMAIL":"Missing both sender bindings"}</dd></div><div><dt className="text-xs text-gray">Dispatch authentication</dt><dd className="mt-1 font-semibold text-navy">{readiness.dispatchSecretConfigured?"Configured":"Not configured"}</dd></div></dl><p className="mt-4 text-xs leading-5 text-gray">Successful delivery, retries and provider idempotency are not proven by these settings.</p></section>
  </OperationsList>;
}
