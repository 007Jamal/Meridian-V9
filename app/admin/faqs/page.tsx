import { redirect } from "next/navigation";
import Link from "next/link";
import AdminTablePage from "@/components/admin/AdminTablePage";
import { requireAdminAccess } from "@/lib/admin-core";
import { operationsPage } from "@/lib/admin-operations-policy";

export default async function FaqsPage({ searchParams }: { searchParams: Promise<{ page?: string | string[] }> }) {
  const page = operationsPage((await searchParams).page), pageSize = 50, start = (page - 1) * pageSize;
  const [{ supabase, allowed }, manage] = await Promise.all([requireAdminAccess("content.view"), requireAdminAccess("content.manage")]);
  if (!allowed) redirect("/login?next=/admin/faqs");
  const { data, error } = await supabase.from("faqs").select("id,question,category,status,featured,display_order,updated_at").order("display_order", { ascending: true }).order("id").range(start, start + pageSize);
  return <AdminTablePage title="FAQs" eyebrow="Content" description="Review public FAQ questions, categories and publication status. Editing and publishing remain in the connected content workflow." rows={data ?? []} error={Boolean(error)} base="/admin/faqs" page={page} hasMore={(data?.length ?? 0) > pageSize} headerAction={manage.allowed ? <Link href="/admin/faqs/new" className="inline-flex rounded-xl bg-navy px-4 py-3 text-sm font-semibold text-white">Prepare an FAQ draft</Link> : undefined} columns={[{ key: "question", label: "Question" }, { key: "category", label: "Category" }, { key: "status", label: "Status" }, { key: "featured", label: "Featured" }, { key: "display_order", label: "Display order" }, { key: "updated_at", label: "Updated" }]} />;
}
