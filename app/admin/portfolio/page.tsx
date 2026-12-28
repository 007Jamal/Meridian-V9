import { redirect } from "next/navigation";
import AdminTablePage from "@/components/admin/AdminTablePage";
import { requireAdminAccess } from "@/lib/admin-core";

export default async function Page() {
  const { supabase, allowed } = await requireAdminAccess("content.view");
  if (!allowed) redirect("/login?next=/admin/portfolio");
  const { data, error } = await supabase.from("portfolio_projects").select("id,title,slug,status,project_type").order("display_order", { ascending: true }).limit(100);
  return <AdminTablePage title="Portfolio" eyebrow="Content" description="Review public portfolio records. Editing and publishing are handled by the connected content workflow." rows={data ?? []} error={Boolean(error)} columns={[{ key: "id", label: "Id" }, { key: "title", label: "Title" }, { key: "slug", label: "Slug" }, { key: "status", label: "Status" }, { key: "project_type", label: "Project Type" }]} />;
}
