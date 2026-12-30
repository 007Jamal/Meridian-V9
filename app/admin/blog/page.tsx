import { redirect } from "next/navigation";
import AdminTablePage from "@/components/admin/AdminTablePage";
import { requireAdminAccessMany } from "@/lib/admin-core";
import { operationsPage } from "@/lib/admin-operations-policy";
import Link from "next/link";

export default async function Page({ searchParams }: { searchParams: Promise<{ page?: string | string[] }> }) {
  const page = operationsPage((await searchParams).page), pageSize = 50, start = (page - 1) * pageSize;
  const access = await requireAdminAccessMany(["content.view", "content.manage"]);
  const { supabase } = access, allowed = access.allowed.get("content.view") === true, canManage = access.allowed.get("content.manage") === true;
  if (!allowed) redirect("/login?next=/admin/blog");
  const { data, error } = await supabase.from("blog_posts").select("id,title,slug,status,published_at").order("updated_at", { ascending: false }).order("id").range(start, start + pageSize);
  return <AdminTablePage title="Blog" eyebrow="Content" description="Review bounded article records. Public entries use a canonical slug and the excerpt as their search description." rows={data ?? []} error={Boolean(error)} base="/admin/blog" page={page} hasMore={(data?.length ?? 0) > pageSize} headerAction={canManage ? <Link href="/admin/blog/new" className="inline-flex rounded-xl bg-navy px-4 py-3 text-sm font-semibold text-white">Prepare article draft</Link> : undefined} columns={[{ key: "id", label: "Id" }, { key: "title", label: "Title" }, { key: "slug", label: "Slug" }, { key: "status", label: "Status" }, { key: "published_at", label: "Published At" }]} />;
}
