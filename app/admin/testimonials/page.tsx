import { redirect } from "next/navigation";
import AdminTablePage from "@/components/admin/AdminTablePage";
import { requireAdminAccess } from "@/lib/admin-core";
import { operationsPage } from "@/lib/admin-operations-policy";
import { testimonialRegisterRow } from "@/lib/public-content-register-policy";
import Link from "next/link";

export default async function Page({ searchParams }: { searchParams: Promise<{ page?: string | string[] }> }) {
  const page = operationsPage((await searchParams).page), pageSize = 50, start = (page - 1) * pageSize;
  const [{ supabase, allowed }, manage] = await Promise.all([requireAdminAccess("content.view"), requireAdminAccess("content.manage")]);
  if (!allowed) redirect("/login?next=/admin/testimonials");
  const result = await supabase.from("testimonials").select("id,client_name,status,created_at").order("created_at", { ascending: false }).order("id").range(start, start + pageSize);
  let rows: ReturnType<typeof testimonialRegisterRow>[] = [];
  let unavailable = Boolean(result.error);
  if (!unavailable) {
    try { rows = (result.data ?? []).slice(0, pageSize).map(testimonialRegisterRow); }
    catch { unavailable = true; }
  }
  return <AdminTablePage title="Testimonials" eyebrow="Content" description="Review bounded testimonial records. Public publication requires separately verified consent evidence." rows={rows} error={unavailable} base="/admin/testimonials" page={page} hasMore={!unavailable && (result.data?.length ?? 0) > pageSize} headerAction={manage.allowed ? <Link href="/admin/testimonials/new" className="inline-flex rounded-xl bg-navy px-4 py-3 text-sm font-semibold text-white">Prepare testimonial</Link> : undefined} columns={[{ key: "id", label: "Id" }, { key: "client_name", label: "Client Name" }, { key: "status", label: "Status" }, { key: "created_at", label: "Created At" }]} />;
}
