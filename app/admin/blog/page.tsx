import { redirect } from "next/navigation";
import AdminTablePage from "@/components/admin/AdminTablePage";
import { requireAdminAccess } from "@/lib/admin-core";

export default async function Page() {
  const { supabase, allowed } = await requireAdminAccess("content.view");
  if (!allowed) redirect("/login?next=/admin/blog");
  const { data, error } = await supabase.from("blog_posts").select("id,title,slug,status,published_at").order("updated_at", { ascending: false }).limit(100);
  return <AdminTablePage title="Blog" eyebrow="Content" description="Review blog records. Editing and publishing are handled by the connected content workflow." rows={data ?? []} error={Boolean(error)} columns={[{ key: "id", label: "Id" }, { key: "title", label: "Title" }, { key: "slug", label: "Slug" }, { key: "status", label: "Status" }, { key: "published_at", label: "Published At" }]} />;
}
