import { redirect } from "next/navigation";
import AdminTablePage from "@/components/admin/AdminTablePage";
import { requireAdminAccess } from "@/lib/admin-core";
import { operationsPage } from "@/lib/admin-operations-policy";

export default async function Page({ searchParams }: { searchParams: Promise<{ page?: string | string[] }> }) {
  const page = operationsPage((await searchParams).page), pageSize = 50, start = (page - 1) * pageSize;
  const { supabase, allowed } = await requireAdminAccess("content.view");
  if (!allowed) redirect("/login?next=/admin/blog");
  const { data, error } = await supabase.from("blog_posts").select("id,title,slug,status,published_at").order("updated_at", { ascending: false }).order("id").range(start, start + pageSize);
  return <AdminTablePage title="Blog" eyebrow="Content" description="Review blog records. Editing and publishing are handled by the connected content workflow." rows={data ?? []} error={Boolean(error)} base="/admin/blog" page={page} hasMore={(data?.length ?? 0) > pageSize} columns={[{ key: "id", label: "Id" }, { key: "title", label: "Title" }, { key: "slug", label: "Slug" }, { key: "status", label: "Status" }, { key: "published_at", label: "Published At" }]} />;
}
