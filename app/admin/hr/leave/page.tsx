import Link from "next/link";
import { loadLeaveRecords, operationsAccess } from "@/lib/admin-operations-data";
import { operationsPage } from "@/lib/admin-operations-policy";
import OperationsList from "@/components/admin/OperationsList";

export default async function LeavePage({ searchParams }: { searchParams: Promise<{ page?: string | string[] }> }) {
  const page = operationsPage((await searchParams).page);
  const access = await operationsAccess("hr.view");
  const result = access.allowed ? await loadLeaveRecords(page) : null;
  return <OperationsList title="Leave records" description="Review recorded leave dates and status. This register omits private reasons and does not approve, cancel or establish wider availability." base="/admin/hr/leave" page={page} denied={!access.allowed} error={access.allowed && !result?.ok} hasMore={Boolean(result?.ok && result.hasMore)} rows={result?.ok ? result.rows.map(record => ({ id: record.id, title: record.leaveType, summary: record.personName || "Employee identity requires separate directory access", meta: `${record.startDate} to ${record.endDate} · ${record.status}` })) : []}>
    <nav aria-label="HR record types" className="flex flex-wrap gap-4 text-sm font-semibold text-accent"><Link href="/admin/hr">Employees</Link><Link href="/admin/hr/contractors">Contractor engagements</Link><Link href="/admin/hr/leave">Leave records</Link><Link href="/admin/training">Training and acknowledgements</Link></nav>
  </OperationsList>;
}
