import { redirect } from "next/navigation";
import AdminShell from "@/components/admin/AdminShell";
import AdminOverviewCounts from "@/components/admin/AdminOverviewCounts";
import { requireAdminAccess } from "@/lib/admin-core";

export default async function AdminPage() {
  const { allowed } = await requireAdminAccess();
  if (!allowed) redirect("/login?next=/admin");
  return <AdminShell title="Operational overview"><div><p className="text-xs font-semibold uppercase tracking-[0.14em] text-accent">Command centre</p><h1 className="mt-1 font-serif text-4xl">Overview</h1><p className="mt-2 text-sm text-gray">One place to manage delivery, people, commercial work, content and governance.</p><div className="mt-7"><AdminOverviewCounts /></div><div className="mt-7 rounded-2xl border border-line bg-white p-6"><h2 className="font-serif text-2xl">Admin operating principle</h2><p className="mt-2 max-w-2xl text-sm leading-6 text-gray">Authority is enforced by authentication, permissions, scope and database policies. This interface is a workspace, not the security boundary.</p></div></div></AdminShell>;
}
