import { redirect } from "next/navigation";
import AdminTablePage from "@/components/admin/AdminTablePage";
import { requireAdminAccess } from "@/lib/admin-core";

export default async function Page() {
  const { supabase, allowed } = await requireAdminAccess("settings.manage");
  if (!allowed) redirect("/login?next=/admin/settings");
  const { data, error } = await supabase.from("site_settings").select("key,updated_at").order("key").limit(101);
  const rows = data?.slice(0, 100).map(item => ({ id: item.key, key: item.key, updated_at: item.updated_at })) ?? [];
  return <AdminTablePage title="Settings" eyebrow="Governance" description={error ? "Settings are unavailable. No values are displayed." : "Review setting names and update times. Values and secrets are not displayed here; editing remains disconnected until each setting has an explicit owner, type and audit rule."} rows={rows} columns={[{ key: "key", label: "Setting" }, { key: "updated_at", label: "Last Updated" }]} />;
}
