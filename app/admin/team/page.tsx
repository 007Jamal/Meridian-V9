import { redirect } from "next/navigation";
import AdminTablePage from "@/components/admin/AdminTablePage";
import { requireAdminAccessMany } from "@/lib/admin-core";
import { operationsPage } from "@/lib/admin-operations-policy";
import { teamProfileRegisterRow } from "@/lib/public-content-register-policy";
import Link from "next/link";

export default async function Page({ searchParams }: { searchParams: Promise<{ page?: string | string[] }> }) {
  const page = operationsPage((await searchParams).page), pageSize = 50, start = (page - 1) * pageSize;
  const access = await requireAdminAccessMany(["content.view", "content.manage"]);
  const { supabase } = access, allowed = access.allowed.get("content.view") === true, canManage = access.allowed.get("content.manage") === true;
  if (!allowed) redirect("/login?next=/admin/team");
  const result = await supabase.from("team_profiles").select("id,name,title:professional_title,is_published").order("order_index", { ascending: true }).order("id").range(start, start + pageSize);
  let rows: ReturnType<typeof teamProfileRegisterRow>[] = [];
  let unavailable = Boolean(result.error);
  if (!unavailable) {
    try { rows = (result.data ?? []).slice(0, pageSize).map(teamProfileRegisterRow); }
    catch { unavailable = true; }
  }
  return <AdminTablePage title="Team" eyebrow="Content" description="Review a bounded public profile register. Public approval, employment context and HR records remain separate." rows={rows} error={unavailable} base="/admin/team" page={page} hasMore={!unavailable && (result.data?.length ?? 0) > pageSize} headerAction={canManage ? <Link href="/admin/team/new" className="inline-flex rounded-xl bg-navy px-4 py-3 text-sm font-semibold text-white">Prepare public profile</Link> : undefined} columns={[{ key: "id", label: "Id" }, { key: "name", label: "Name" }, { key: "title", label: "Title" }, { key: "is_published", label: "Is Published" }]} />;
}
