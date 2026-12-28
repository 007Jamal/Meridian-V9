import Link from "next/link";
import { notFound } from "next/navigation";
import EmploymentLifecyclePreparation from "@/components/admin/EmploymentLifecyclePreparation";
import EmployeeReviewPreparation from "@/components/admin/EmployeeReviewPreparation";
import { loadEmployment, operationsAccess } from "@/lib/admin-operations-data";
import { workspaceDate } from "@/lib/admin-structure-data";
import AdminShell from "@/components/admin/AdminShell";
import OperationsNav from "@/components/admin/OperationsNav";
import WorkspaceState from "@/components/admin/WorkspaceState";

export default async function EmploymentDetail({ id, kind }: { id: string; kind: "employees" | "contractors" }) {
  const [result, directory] = await Promise.all([loadEmployment(kind, 1, id), operationsAccess("staff.view")]);
  if (!result.ok) {
    if (result.status === 404) notFound();
    return <AdminShell title="HR record"><OperationsNav/><WorkspaceState error={result.status !== 403} title={result.status === 403 ? "Permission required" : "HR record unavailable"} description="We could not verify and load this HR record."/></AdminShell>;
  }
  const record = result.rows[0];
  return <AdminShell title="HR record">
    <OperationsNav/>
    <div className="space-y-6">
      <Link href={kind === "employees" ? "/admin/hr" : "/admin/hr/contractors"} className="text-sm font-semibold text-accent">Back to HR records</Link>
      <header><h1 className="break-words font-serif text-4xl">{record.number || record.title}</h1><p className="mt-3 text-sm text-gray">{record.title} · {record.status}</p></header>
      <section className="rounded-2xl border border-line bg-white p-5 sm:p-7">
        <h2 className="font-serif text-2xl">Lifecycle record</h2>
        <dl className="mt-5 grid gap-5 text-sm sm:grid-cols-2"><div><dt className="text-gray">Starts</dt><dd className="mt-1 font-semibold">{workspaceDate(record.startsAt)}</dd></div><div><dt className="text-gray">Ends</dt><dd className="mt-1 font-semibold">{workspaceDate(record.endsAt)}</dd></div></dl>
        {record.scope && <p className="mt-5 whitespace-pre-wrap break-words text-sm leading-7 text-gray">{record.scope}</p>}
        {directory.allowed && <Link href={`/admin/people/${record.profileId}`} className="mt-5 inline-flex text-sm font-semibold text-accent">Open associated account</Link>}
      </section>
      <EmploymentLifecyclePreparation kind={kind} currentStatus={record.status}/>
      {kind === "employees" && <EmployeeReviewPreparation/>}
      <section className="rounded-2xl border border-line bg-white p-5 sm:p-7">
        <h2 className="font-serif text-2xl">Training and resource records</h2>
        <p className="mt-3 text-sm leading-7 text-gray">Review the applicable versioned training or policy resources and their stored acknowledgements. This HR record does not prove that a training item was completed.</p>
        <Link href="/admin/training" className="mt-5 inline-flex text-sm font-semibold text-accent">Open training resources</Link>
      </section>
    </div>
  </AdminShell>;
}
