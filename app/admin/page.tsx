import { redirect } from "next/navigation";
import AdminShell from "@/components/admin/AdminShell";
import { getAdminOverview, requireAdminAccess } from "@/lib/admin-core";

export default async function AdminPage() {
  const { supabase, allowed } = await requireAdminAccess();
  if (!allowed) redirect("/login?next=/admin");
  const counts = await getAdminOverview(supabase);
  return <AdminShell title="Operational overview"><div><p className="text-xs font-semibold uppercase tracking-[0.14em] text-accent">Command centre</p><h1 className="mt-1 font-serif text-4xl">Overview</h1><p className="mt-2 text-sm text-gray">One place to manage delivery, people, commercial work, content and governance.</p><div className="mt-7 grid gap-3 sm:grid-cols-2 xl:grid-cols-3">{counts?.map(item => <div key={item.label} className="rounded-2xl border border-line bg-white p-5"><p className="text-xs text-gray">{item.label}</p><p className="mt-2 text-3xl font-semibold">{item.count ?? <span className="text-base text-gray">Unavailable</span>}</p></div>)}</div><div className="mt-7 rounded-2xl border border-line bg-white p-6"><h2 className="font-serif text-2xl">Admin operating principle</h2><p className="mt-2 max-w-2xl text-sm leading-6 text-gray">Authority is enforced by authentication, permissions, scope and database policies. This interface is a workspace, not the security boundary.</p></div></div></AdminShell>;
}
