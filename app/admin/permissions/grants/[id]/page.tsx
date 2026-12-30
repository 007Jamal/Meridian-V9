import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import AdminShell from "@/components/admin/AdminShell";
import OperationsNav from "@/components/admin/OperationsNav";
import WorkspaceState from "@/components/admin/WorkspaceState";
import GrantRevocationPreparation from "@/components/admin/GrantRevocationPreparation";
import { isUuid } from "@/lib/client-commercial-policy";
import { loadPermissionGrant, operationsAccess } from "@/lib/admin-operations-data";
import { workspaceDate } from "@/lib/admin-structure-data";

export default async function PermissionGrantPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!isUuid(id)) notFound();
  const [access, result] = await Promise.all([operationsAccess("permissions.manage"), loadPermissionGrant(id)]);
  if (!access.allowed) redirect("/login?next=/admin/permissions/grants");
  if (!result.ok) {
    if (result.status === 404) notFound();
    return <AdminShell title="Permission grant"><OperationsNav/><WorkspaceState error title="Grant unavailable" description="We could not verify and load this grant record."/></AdminShell>;
  }
  const grant = result.record;
  const state = grant.revokedAt ? "Revoked" : grant.expiresAt && Date.parse(grant.expiresAt) <= Date.now() ? "Expired" : grant.startsAt && Date.parse(grant.startsAt) > Date.now() ? "Scheduled" : "Recorded; effectiveness unverified";
  const revocationEligible = !grant.revokedAt && !(grant.expiresAt && Date.parse(grant.expiresAt) <= Date.now());
  return <AdminShell title="Permission grant"><OperationsNav/><div className="space-y-6">
    <Link href="/admin/permissions/grants" className="text-sm font-semibold text-accent">Back to grant records</Link>
    <header><p className="text-xs font-semibold uppercase tracking-[0.14em] text-accent">Recorded permission grant</p><h1 className="mt-2 break-words font-serif text-4xl">{grant.permissionKey}</h1></header>
    <section className="rounded-2xl border border-line bg-white p-5 sm:p-7"><h2 className="font-serif text-2xl">Grant scope and dates</h2><dl className="mt-5 grid gap-4 text-sm sm:grid-cols-2"><div><dt className="font-semibold">User record</dt><dd className="mt-1 break-all text-gray">{grant.userId}</dd></div><div><dt className="font-semibold">Grant type</dt><dd className="mt-1 text-gray">{grant.grantType}</dd></div><div><dt className="font-semibold">Scope</dt><dd className="mt-1 text-gray">{grant.scopeType}{grant.scopeId ? ` · ${grant.scopeId}` : ""}</dd></div><div><dt className="font-semibold">Recorded state</dt><dd className="mt-1 text-gray">{state}</dd></div><div><dt className="font-semibold">Starts</dt><dd className="mt-1 text-gray">{workspaceDate(grant.startsAt)}</dd></div><div><dt className="font-semibold">Expires</dt><dd className="mt-1 text-gray">{workspaceDate(grant.expiresAt)}</dd></div><div><dt className="font-semibold">Revoked</dt><dd className="mt-1 text-gray">{workspaceDate(grant.revokedAt)}</dd></div><div className="sm:col-span-2"><dt className="font-semibold">Recorded reason</dt><dd className="mt-1 whitespace-pre-wrap break-words leading-7 text-gray">{grant.reason || "No reason recorded."}</dd></div></dl></section>
    <p className="rounded-2xl border border-amber-300 bg-amber-50 p-5 text-sm leading-7">A grant record is not proof of effective access. Role defaults, account state, scope enforcement, assignment, relationship and governance rules still apply.</p>
    <GrantRevocationPreparation eligible={revocationEligible} permissionKey={grant.permissionKey} userId={grant.userId} scope={`${grant.scopeType}${grant.scopeId ? ` · ${grant.scopeId}` : ""}`}/>
  </div></AdminShell>;
}
