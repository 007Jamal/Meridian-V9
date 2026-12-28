import { redirect } from "next/navigation";
import AdminTablePage from "@/components/admin/AdminTablePage";
import { requireAdminAccess } from "@/lib/admin-core";
import { operationsPage } from "@/lib/admin-operations-policy";

export default async function Page({ searchParams }: { searchParams: Promise<{ page?: string | string[] }> }) {
  const page = operationsPage((await searchParams).page), pageSize = 50, start = (page - 1) * pageSize;
  const { supabase, allowed } = await requireAdminAccess("content.view");
  if (!allowed) redirect("/login?next=/admin/team");
  const { data, error } = await supabase.from("team_profiles").select("id,name,title:professional_title,is_published").order("order_index", { ascending: true }).order("id").range(start, start + pageSize);
  return <AdminTablePage title="Team" eyebrow="Content" description="Review public team profiles. Editing and publishing are handled by the connected content workflow." rows={data ?? []} error={Boolean(error)} base="/admin/team" page={page} hasMore={(data?.length ?? 0) > pageSize} columns={[{ key: "id", label: "Id" }, { key: "name", label: "Name" }, { key: "title", label: "Title" }, { key: "is_published", label: "Is Published" }]} />;
}
