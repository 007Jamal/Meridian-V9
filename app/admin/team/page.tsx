import { redirect } from "next/navigation";
import AdminTablePage from "@/components/admin/AdminTablePage";
import { requireAdminAccess } from "@/lib/admin-core";
import { operationsPage } from "@/lib/admin-operations-policy";
import Link from "next/link";

export default async function Page({ searchParams }: { searchParams: Promise<{ page?: string | string[] }> }) {
  const page = operationsPage((await searchParams).page), pageSize = 50, start = (page - 1) * pageSize;
  const [{ supabase, allowed }, manage] = await Promise.all([requireAdminAccess("content.view"), requireAdminAccess("content.manage")]);
  if (!allowed) redirect("/login?next=/admin/team");
  const { data, error } = await supabase.from("team_profiles").select("id,name,title:professional_title,is_published").order("order_index", { ascending: true }).order("id").range(start, start + pageSize);
  return <AdminTablePage title="Team" eyebrow="Content" description="Review a bounded public profile register. Public approval, employment context and HR records remain separate." rows={data ?? []} error={Boolean(error)} base="/admin/team" page={page} hasMore={(data?.length ?? 0) > pageSize} headerAction={manage.allowed ? <Link href="/admin/team/new" className="inline-flex rounded-xl bg-navy px-4 py-3 text-sm font-semibold text-white">Prepare public profile</Link> : undefined} columns={[{ key: "id", label: "Id" }, { key: "name", label: "Name" }, { key: "title", label: "Title" }, { key: "is_published", label: "Is Published" }]} />;
}
