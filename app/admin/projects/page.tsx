import { redirect } from "next/navigation";
import AdminTablePage from "@/components/admin/AdminTablePage";
import { requireAdminAccess } from "@/lib/admin-core";

export default async function Page() {
  const { supabase, allowed } = await requireAdminAccess("projects.view");
  if (!allowed) redirect("/login?next=/admin/projects");
  const { data } = await supabase.from("projects").select("id,title,status,created_at").limit(100);
  return <AdminTablePage title="Projects" eyebrow="Delivery" description="Manage projects within the Meridian operating system." rows={data ?? []} columns={[{ key: "id", label: "Id" }, { key: "title", label: "Title" }, { key: "status", label: "Status" }, { key: "created_at", label: "Created At" }]} />;
}
