import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import AdminShell from "@/components/admin/AdminShell";
import OperationsNav from "@/components/admin/OperationsNav";
import WorkspaceState from "@/components/admin/WorkspaceState";
import { loadPermissionCatalogEntry, operationsAccess } from "@/lib/admin-operations-data";

export default async function PermissionCatalogEntryPage({ params }: { params: Promise<{ key: string }> }) {
  const { key } = await params;
  if (!/^[a-z][a-z0-9._-]{0,99}$/.test(key)) notFound();
  const [access, result] = await Promise.all([operationsAccess("permissions.manage"), loadPermissionCatalogEntry(key)]);
  if (!access.allowed) redirect("/login?next=/admin/permissions/catalog");
  if (!result.ok) {
    if (result.status === 404) notFound();
    return <AdminShell title="Permission catalog entry"><OperationsNav/><WorkspaceState error title="Catalog entry unavailable" description="We could not verify and load this permission entry."/></AdminShell>;
  }
  const permission = result.record;
  return <AdminShell title="Permission catalog entry"><OperationsNav/><div className="space-y-6">
    <Link href="/admin/permissions/catalog" className="text-sm font-semibold text-accent">Back to permission catalog</Link>
    <header><p className="text-xs font-semibold uppercase tracking-[0.14em] text-accent">Registered permission</p><h1 className="mt-2 break-words font-serif text-4xl">{permission.name}</h1><p className="mt-3 break-all text-sm text-gray">{permission.key}</p></header>
    <section className="rounded-2xl border border-line bg-white p-5 sm:p-7"><h2 className="font-serif text-2xl">Permission definition</h2><dl className="mt-5 grid gap-4 text-sm sm:grid-cols-2"><div><dt className="font-semibold">Domain</dt><dd className="mt-1 text-gray">{permission.domain}</dd></div><div><dt className="font-semibold">Sensitivity</dt><dd className="mt-1 text-gray">{permission.sensitive ? "Sensitive" : "Standard"}</dd></div><div className="sm:col-span-2"><dt className="font-semibold">Description</dt><dd className="mt-1 whitespace-pre-wrap break-words leading-7 text-gray">{permission.description || "No description recorded."}</dd></div></dl></section>
    <Link href={`/admin/permissions/request?permission=${encodeURIComponent(permission.key)}`} className="inline-flex min-h-11 items-center rounded-xl bg-navy px-4 py-3 text-sm font-semibold text-white">Prepare a request for this permission</Link>
    <p className="rounded-2xl border border-amber-300 bg-amber-50 p-5 text-sm leading-7">A catalog definition describes a possible permission. It does not grant access or override account, scope, department, assignment, relationship or governance checks.</p>
  </div></AdminShell>;
}
