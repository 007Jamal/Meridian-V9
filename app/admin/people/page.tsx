import { redirect } from "next/navigation";
import AdminTablePage from "@/components/admin/AdminTablePage";
import { requireAdminAccess } from "@/lib/admin-core";

export default async function Page() {
  const { supabase, allowed } = await requireAdminAccess("staff.view");
  if (!allowed) redirect("/login?next=/admin/people");
  const { data } = await supabase.from("profiles").select("id,full_name,email,role,department_id,employment_status").limit(100);
  return <AdminTablePage title="People" eyebrow="People" description="Manage people within the Meridian operating system." rows={data ?? []} columns={[{ key: "id", label: "Id" }, { key: "full_name", label: "Full Name" }, { key: "email", label: "Email" }, { key: "role", label: "Role" }, { key: "department_id", label: "Department Id" }, { key: "employment_status", label: "Employment Status" }]} />;
}
