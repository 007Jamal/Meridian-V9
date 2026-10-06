import { redirect } from "next/navigation";
import AdminTablePage from "@/components/admin/AdminTablePage";
import { requireAdminAccess } from "@/lib/admin-core";

export default async function Page() {
  const { supabase, allowed } = await requireAdminAccess("content.view");
  if (!allowed) redirect("/login?next=/admin/team");
  const { data } = await supabase.from("team_profiles").select("id,name,title,is_published").limit(100);
  return <AdminTablePage title="Team" eyebrow="Content" description="Manage team within the Meridian operating system." rows={data ?? []} columns={[{ key: "id", label: "Id" }, { key: "name", label: "Name" }, { key: "title", label: "Title" }, { key: "is_published", label: "Is Published" }]} />;
}
