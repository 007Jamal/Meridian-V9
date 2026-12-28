import { redirect } from "next/navigation";
import AdminTablePage from "@/components/admin/AdminTablePage";
import { requireAdminAccess } from "@/lib/admin-core";

export default async function Page() {
  const { supabase, allowed } = await requireAdminAccess("content.view");
  if (!allowed) redirect("/login?next=/admin/team");
  const { data, error } = await supabase.from("team_profiles").select("id,name,title:professional_title,is_published").order("order_index", { ascending: true }).limit(100);
  return <AdminTablePage title="Team" eyebrow="Content" description="Review public team profiles. Editing and publishing are handled by the connected content workflow." rows={data ?? []} error={Boolean(error)} columns={[{ key: "id", label: "Id" }, { key: "name", label: "Name" }, { key: "title", label: "Title" }, { key: "is_published", label: "Is Published" }]} />;
}
