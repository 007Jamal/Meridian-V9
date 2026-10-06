import { redirect } from "next/navigation";
import AdminTablePage from "@/components/admin/AdminTablePage";
import { requireAdminAccess } from "@/lib/admin-core";

export default async function Page() {
  const { supabase, allowed } = await requireAdminAccess("settings.manage");
  if (!allowed) redirect("/login?next=/admin/settings");
  const { data } = await supabase.from("site_settings").select("key,value,updated_at").limit(100);
  return <AdminTablePage title="Settings" eyebrow="Governance" description="Manage settings within the Meridian operating system." rows={data ?? []} columns={[{ key: "key", label: "Key" }, { key: "value", label: "Value" }, { key: "updated_at", label: "Updated At" }]} />;
}
