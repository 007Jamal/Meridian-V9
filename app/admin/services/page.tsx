import { redirect } from "next/navigation";
import AdminTablePage from "@/components/admin/AdminTablePage";
import { requireAdminAccessMany } from "@/lib/admin-core";
import { operationsPage } from "@/lib/admin-operations-policy";
import Link from "next/link";

export default async function Page({ searchParams }: { searchParams: Promise<{ page?: string | string[] }> }) {
  const page = operationsPage((await searchParams).page), pageSize = 50, start = (page - 1) * pageSize;
  const access = await requireAdminAccessMany(["content.view", "content.manage"]);
  const { supabase } = access, allowed = access.allowed.get("content.view") === true, canManage = access.allowed.get("content.manage") === true;
  if (!allowed) redirect("/login?next=/admin/services");
  const { data, error } = await supabase.from("services").select("id,name,slug,is_active,is_coming_soon").order("order_index", { ascending: true }).order("id").range(start, start + pageSize);
  return <AdminTablePage title="Services" eyebrow="Content" description="Review the bounded service register. Public copy is currently rendered from a separate local source; changes here do not update the public site." rows={data ?? []} error={Boolean(error)} base="/admin/services" page={page} hasMore={(data?.length ?? 0) > pageSize} headerAction={canManage ? <Link href="/admin/services/new" className="inline-flex rounded-xl bg-navy px-4 py-3 text-sm font-semibold text-white">Prepare service draft</Link> : undefined} columns={[{ key: "id", label: "Id" }, { key: "name", label: "Name" }, { key: "slug", label: "Slug" }, { key: "is_active", label: "Is Active" }, { key: "is_coming_soon", label: "Is Coming Soon" }]} />;
}
