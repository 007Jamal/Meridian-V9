import Link from "next/link";
import { notFound } from "next/navigation";
import AdminShell from "@/components/admin/AdminShell";
import OperationsNav from "@/components/admin/OperationsNav";
import WorkspaceState from "@/components/admin/WorkspaceState";
import { isUuid } from "@/lib/client-commercial-policy";
import { loadLeaveRecords, operationsAccess } from "@/lib/admin-operations-data";

export default async function LeaveDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!isUuid(id)) notFound();
  const access = await operationsAccess("hr.view"), result = access.allowed ? await loadLeaveRecords(1, id) : null;
  if (!result?.ok) {
    if (result?.status === 404) notFound();
    return <AdminShell title="Leave record"><OperationsNav/><WorkspaceState error={access.allowed} title={access.allowed ? "Leave record unavailable" : "Permission required"} description="We could not verify and load this leave record."/></AdminShell>;
  }
  const record = result.rows[0];
  return <AdminShell title="Leave record"><OperationsNav/><div className="space-y-6"><Link href="/admin/hr/leave" className="text-sm font-semibold text-accent">Back to leave records</Link><header><p className="text-xs font-semibold uppercase tracking-[0.14em] text-accent">Human resources</p><h1 className="mt-2 font-serif text-4xl">{record.leaveType}</h1><p className="mt-3 text-sm text-gray">Recorded status: {record.status}</p></header><section className="rounded-2xl border border-line bg-white p-5 sm:p-7"><h2 className="font-serif text-2xl">Recorded dates</h2><dl className="mt-5 grid gap-5 text-sm sm:grid-cols-2"><div><dt className="text-gray">From</dt><dd className="mt-1 font-semibold">{record.startDate}</dd></div><div><dt className="text-gray">Through</dt><dd className="mt-1 font-semibold">{record.endDate}</dd></div><div><dt className="text-gray">Employee</dt><dd className="mt-1 font-semibold">{record.personName || "Identity requires separate directory access"}</dd></div></dl><p className="mt-5 rounded-xl border border-amber-300 bg-amber-50 p-4 text-sm leading-6">This is a read-only record view. Approval, cancellation, private reasons and project availability are not represented here.</p></section></div></AdminShell>;
}
