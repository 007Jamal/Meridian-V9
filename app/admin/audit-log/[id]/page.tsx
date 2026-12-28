import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import AdminShell from "@/components/admin/AdminShell";
import OperationsNav from "@/components/admin/OperationsNav";
import WorkspaceState from "@/components/admin/WorkspaceState";
import { isUuid } from "@/lib/client-commercial-policy";
import { loadAuditEvent, operationsAccess } from "@/lib/admin-operations-data";
import { workspaceDate } from "@/lib/admin-structure-data";

export default async function AuditEventPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!isUuid(id)) notFound();
  const [access, result] = await Promise.all([operationsAccess("audit.view"), loadAuditEvent(id)]);
  if (!access.allowed) redirect("/login?next=/admin/audit-log");
  if (!result.ok) {
    if (result.status === 404) notFound();
    return <AdminShell title="Audit event"><OperationsNav/><WorkspaceState error title="Audit event unavailable" description="We could not verify and load this event."/></AdminShell>;
  }
  const event = result.record;
  return <AdminShell title="Audit event"><OperationsNav/><div className="space-y-6">
    <Link href="/admin/audit-log" className="text-sm font-semibold text-accent">Back to audit log</Link>
    <header><p className="text-xs font-semibold uppercase tracking-[0.14em] text-accent">Recorded governance event</p><h1 className="mt-2 break-words font-serif text-4xl">{event.action}</h1></header>
    <section className="rounded-2xl border border-line bg-white p-5 sm:p-7"><h2 className="font-serif text-2xl">Event summary</h2><p className="mt-4 whitespace-pre-wrap break-words text-sm leading-7">{event.summary || "No summary was recorded."}</p><dl className="mt-6 grid gap-4 text-sm sm:grid-cols-2"><div><dt className="font-semibold">Target table</dt><dd className="mt-1 text-gray">{event.targetTable || "Not recorded"}</dd></div><div><dt className="font-semibold">Target ID</dt><dd className="mt-1 break-all text-gray">{event.targetId || "Not recorded"}</dd></div><div><dt className="font-semibold">Recorded at</dt><dd className="mt-1 text-gray">{workspaceDate(event.createdAt)}</dd></div><div><dt className="font-semibold">Event ID</dt><dd className="mt-1 break-all text-gray">{event.id}</dd></div></dl></section>
    <p className="rounded-2xl border border-line bg-pale p-5 text-sm leading-7 text-gray">This review omits private before/after payloads, network addresses and session identifiers. It does not provide an audit edit or delete action.</p>
  </div></AdminShell>;
}
