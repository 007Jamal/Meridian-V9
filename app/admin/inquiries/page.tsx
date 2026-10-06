import { redirect } from "next/navigation";
import AdminTablePage from "@/components/admin/AdminTablePage";
import { requireAdminAccess } from "@/lib/admin-core";

export default async function Page() {
  const { supabase, allowed } = await requireAdminAccess("crm.view");
  if (!allowed) redirect("/login?next=/admin/inquiries");
  const { data } = await supabase.from("inquiries").select("id,name,email,status,created_at").limit(100);
  return <AdminTablePage title="Enquiries" eyebrow="Commercial" description="Manage enquiries within the Meridian operating system." rows={data ?? []} columns={[{ key: "id", label: "Id" }, { key: "name", label: "Name" }, { key: "email", label: "Email" }, { key: "status", label: "Status" }, { key: "created_at", label: "Created At" }]} />;
}
