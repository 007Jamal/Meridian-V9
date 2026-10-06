import { redirect } from "next/navigation";
import AdminTablePage from "@/components/admin/AdminTablePage";
import { requireAdminAccess } from "@/lib/admin-core";

export default async function Page() {
  const { supabase, allowed } = await requireAdminAccess("notifications.manage");
  if (!allowed) redirect("/login?next=/admin/notifications");
  const { data } = await supabase.from("notifications").select("id,notification_type,title,priority,created_at").limit(100);
  return <AdminTablePage title="Notifications" eyebrow="Governance" description="Manage notifications within the Meridian operating system." rows={data ?? []} columns={[{ key: "id", label: "Id" }, { key: "notification_type", label: "Notification Type" }, { key: "title", label: "Title" }, { key: "priority", label: "Priority" }, { key: "created_at", label: "Created At" }]} />;
}
