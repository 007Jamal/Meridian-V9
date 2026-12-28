import { redirect } from "next/navigation";
import AdminTablePage from "@/components/admin/AdminTablePage";
import { requireAdminAccess } from "@/lib/admin-core";
import { operationsPage } from "@/lib/admin-operations-policy";

export default async function Page({ searchParams }: { searchParams: Promise<{ page?: string | string[] }> }) {
  const page = operationsPage((await searchParams).page), pageSize = 50, start = (page - 1) * pageSize;
  const { supabase, allowed } = await requireAdminAccess("content.view");
  if (!allowed) redirect("/login?next=/admin/services");
  const { data, error } = await supabase.from("services").select("id,name,slug,is_active,is_coming_soon").order("order_index", { ascending: true }).order("id").range(start, start + pageSize);
  return <AdminTablePage title="Services" eyebrow="Content" description="Review public service records. Editing and publishing are handled by the connected content workflow." rows={data ?? []} error={Boolean(error)} base="/admin/services" page={page} hasMore={(data?.length ?? 0) > pageSize} columns={[{ key: "id", label: "Id" }, { key: "name", label: "Name" }, { key: "slug", label: "Slug" }, { key: "is_active", label: "Is Active" }, { key: "is_coming_soon", label: "Is Coming Soon" }]} />;
}
