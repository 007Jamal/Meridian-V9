import Link from "next/link";
import OperationsList from "@/components/admin/OperationsList";
import { loadRecruitmentOpenings, operationsAccess } from "@/lib/admin-operations-data";
import { operationsPage } from "@/lib/admin-operations-policy";

export default async function RecruitmentPage({ searchParams }: { searchParams: Promise<{ page?: string | string[] }> }) {
  const page = operationsPage((await searchParams).page), access = await operationsAccess("hr.view"), result = access.allowed ? await loadRecruitmentOpenings(page) : null;
  return <OperationsList title="Recruitment openings" description="Review recorded role openings and their status. Candidate records require separate HR management access; this view does not publish or change a hiring decision." base="/admin/hr/recruitment" page={page} denied={!access.allowed} error={access.allowed && !result?.ok} hasMore={Boolean(result?.ok && result.hasMore)} rows={result?.ok ? result.rows.map(record => ({ id: record.id, title: record.title, summary: record.employmentType || "Employment type not recorded", meta: record.status })) : []}>
    <nav aria-label="HR record types" className="flex flex-wrap gap-4 text-sm font-semibold text-accent"><Link href="/admin/hr">Employees</Link><Link href="/admin/hr/contractors">Contractor engagements</Link><Link href="/admin/hr/leave">Leave records</Link><Link href="/admin/hr/recruitment">Recruitment</Link><Link href="/admin/training">Training and acknowledgements</Link></nav>
  </OperationsList>;
}
