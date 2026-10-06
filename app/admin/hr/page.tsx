import { redirect } from "next/navigation";
import AdminTablePage from "@/components/admin/AdminTablePage";
import { requireAdminAccess } from "@/lib/admin-core";

export default async function Page() {
  const { supabase, allowed } = await requireAdminAccess("hr.view");
  if (!allowed) redirect("/login?next=/admin/hr");
  const { data } = await supabase.from("employee_records").select("id,profile_id,employee_number,job_title,employment_status,start_date,end_date").limit(100);
  return <AdminTablePage title="HR" eyebrow="People" description="Manage hr within the Meridian operating system." rows={data ?? []} columns={[{ key: "id", label: "Id" }, { key: "profile_id", label: "Profile Id" }, { key: "employee_number", label: "Employee Number" }, { key: "job_title", label: "Job Title" }, { key: "employment_status", label: "Employment Status" }, { key: "start_date", label: "Start Date" }, { key: "end_date", label: "End Date" }]} />;
}
