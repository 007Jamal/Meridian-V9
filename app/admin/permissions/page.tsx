import { redirect } from "next/navigation";
import AdminTablePage from "@/components/admin/AdminTablePage";
import { requireAdminAccess } from "@/lib/admin-core";

export default async function Page() {
  const { supabase, allowed } = await requireAdminAccess("permissions.manage");
  if (!allowed) redirect("/login?next=/admin/permissions");
  const { data } = await supabase.from("permission_requests").select("id,request_type,status,created_at").limit(100);
  return <AdminTablePage title="Permissions" eyebrow="Governance" description="Manage permissions within the Meridian operating system." rows={data ?? []} columns={[{ key: "id", label: "Id" }, { key: "request_type", label: "Request Type" }, { key: "status", label: "Status" }, { key: "created_at", label: "Created At" }]} />;
}
