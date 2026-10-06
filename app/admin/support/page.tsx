import { redirect } from "next/navigation";
import AdminTablePage from "@/components/admin/AdminTablePage";
import { requireAdminAccess } from "@/lib/admin-core";

export default async function Page() {
  const { supabase, allowed } = await requireAdminAccess("communication.view");
  if (!allowed) redirect("/login?next=/admin/support");
  const { data } = await supabase.from("support_cases").select("id,title,status,priority,created_at").limit(100);
  return <AdminTablePage title="Support" eyebrow="Work" description="Manage support within the Meridian operating system." rows={data ?? []} columns={[{ key: "id", label: "Id" }, { key: "title", label: "Title" }, { key: "status", label: "Status" }, { key: "priority", label: "Priority" }, { key: "created_at", label: "Created At" }]} />;
}
