import { redirect } from "next/navigation";
import AdminTablePage from "@/components/admin/AdminTablePage";
import { requireAdminAccess } from "@/lib/admin-core";

export default async function Page() {
  const { supabase, allowed } = await requireAdminAccess("content.view");
  if (!allowed) redirect("/login?next=/admin/services");
  const { data } = await supabase.from("services").select("id,name,slug,is_active,is_coming_soon").limit(100);
  return <AdminTablePage title="Services" eyebrow="Content" description="Manage services within the Meridian operating system." rows={data ?? []} columns={[{ key: "id", label: "Id" }, { key: "name", label: "Name" }, { key: "slug", label: "Slug" }, { key: "is_active", label: "Is Active" }, { key: "is_coming_soon", label: "Is Coming Soon" }]} />;
}
