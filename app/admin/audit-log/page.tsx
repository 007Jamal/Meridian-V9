import { redirect } from "next/navigation";
import AdminTablePage from "@/components/admin/AdminTablePage";
import { requireAdminAccess } from "@/lib/admin-core";

export default async function Page() {
  const { supabase, allowed } = await requireAdminAccess("audit.view");
  if (!allowed) redirect("/login?next=/admin/audit-log");
  const { data } = await supabase.from("audit_log").select("id,action,target_table,target_id,summary,created_at").limit(100);
  return <AdminTablePage title="Audit log" eyebrow="Governance" description="Manage audit log within the Meridian operating system." rows={data ?? []} columns={[{ key: "id", label: "Id" }, { key: "action", label: "Action" }, { key: "target_table", label: "Target Table" }, { key: "target_id", label: "Target Id" }, { key: "summary", label: "Summary" }, { key: "created_at", label: "Created At" }]} />;
}
