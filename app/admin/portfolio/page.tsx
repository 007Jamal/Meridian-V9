import { redirect } from "next/navigation";
import AdminTablePage from "@/components/admin/AdminTablePage";
import { requireAdminAccessMany } from "@/lib/admin-core";
import { operationsPage } from "@/lib/admin-operations-policy";
import Link from "next/link";

export default async function Page({ searchParams }: { searchParams: Promise<{ page?: string | string[] }> }) {
  const page = operationsPage((await searchParams).page), pageSize = 50, start = (page - 1) * pageSize;
  const access = await requireAdminAccessMany(["content.view", "content.manage"]);
  const { supabase } = access, allowed = access.allowed.get("content.view") === true, canManage = access.allowed.get("content.manage") === true;
  if (!allowed) redirect("/login?next=/admin/portfolio");
  const { data, error } = await supabase.from("portfolio_projects").select("id,title,slug,status,project_type").order("display_order", { ascending: true }).order("id").range(start, start + pageSize);
  return <AdminTablePage title="Portfolio" eyebrow="Content" description="Review bounded public project entries. Concept work remains distinct from delivered client work." rows={data ?? []} error={Boolean(error)} base="/admin/portfolio" page={page} hasMore={(data?.length ?? 0) > pageSize} headerAction={canManage ? <Link href="/admin/portfolio/new" className="inline-flex rounded-xl bg-navy px-4 py-3 text-sm font-semibold text-white">Prepare portfolio entry</Link> : undefined} columns={[{ key: "id", label: "Id" }, { key: "title", label: "Title" }, { key: "slug", label: "Slug" }, { key: "status", label: "Status" }, { key: "project_type", label: "Project Type" }]} />;
}
