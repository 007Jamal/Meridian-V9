import { redirect } from "next/navigation";
import AdminTablePage from "@/components/admin/AdminTablePage";
import { requireAdminAccess } from "@/lib/admin-core";

export default async function Page() {
  const { supabase, allowed } = await requireAdminAccess("content.view");
  if (!allowed) redirect("/login?next=/admin/testimonials");
  const { data } = await supabase.from("testimonials").select("id,client_name,status,created_at").limit(100);
  return <AdminTablePage title="Testimonials" eyebrow="Content" description="Manage testimonials within the Meridian operating system." rows={data ?? []} columns={[{ key: "id", label: "Id" }, { key: "client_name", label: "Client Name" }, { key: "status", label: "Status" }, { key: "created_at", label: "Created At" }]} />;
}
