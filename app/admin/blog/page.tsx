import { redirect } from "next/navigation";
import AdminTablePage from "@/components/admin/AdminTablePage";
import { requireAdminAccess } from "@/lib/admin-core";

export default async function Page() {
  const { supabase, allowed } = await requireAdminAccess("content.view");
  if (!allowed) redirect("/login?next=/admin/blog");
  const { data } = await supabase.from("blog_posts").select("id,title,slug,status,published_at").limit(100);
  return <AdminTablePage title="Blog" eyebrow="Content" description="Manage blog within the Meridian operating system." rows={data ?? []} columns={[{ key: "id", label: "Id" }, { key: "title", label: "Title" }, { key: "slug", label: "Slug" }, { key: "status", label: "Status" }, { key: "published_at", label: "Published At" }]} />;
}
