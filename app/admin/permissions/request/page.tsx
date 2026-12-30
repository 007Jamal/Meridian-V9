import Link from "next/link";
import { redirect } from "next/navigation";
import AdminShell from "@/components/admin/AdminShell";
import OperationsNav from "@/components/admin/OperationsNav";
import WorkspaceState from "@/components/admin/WorkspaceState";
import PermissionRequestPreparation from "@/components/admin/PermissionRequestPreparation";
import { applicationRole, isActiveProfile } from "@/lib/access-policy";
import { createClient } from "@/lib/supabase/server";

export default async function PermissionRequestPreparationPage({searchParams}:{searchParams:Promise<{permission?:string|string[]}>}) {
  const requestedPermission=(await searchParams).permission;
  const initialPermissionKey=typeof requestedPermission==="string"&&/^[a-z][a-z0-9._-]{0,99}$/.test(requestedPermission)?requestedPermission:"";
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/login?next=/admin/permissions/request");
  const { data: profile, error } = await supabase.from("profiles").select("role,employment_status,suspended_at").eq("id", user.id).maybeSingle();
  const role = applicationRole(profile?.role);
  const internal = !error && isActiveProfile(profile) && role !== null && role !== "client";
  if (!internal) return <AdminShell title="Prepare an access request"><OperationsNav/><WorkspaceState error title="Internal account required" description="This request preparation is available only to a signed-in active internal account. We could not verify that account state, so no request fields are available."/></AdminShell>;
  return <AdminShell title="Prepare an access request"><OperationsNav/><div className="mx-auto max-w-3xl space-y-6"><Link href="/admin/permissions" className="text-sm font-semibold text-accent">Back to permission requests</Link><header><p className="text-xs font-semibold uppercase tracking-[0.14em] text-accent">Access governance</p><h1 className="mt-2 font-serif text-4xl">Request a permission</h1><p className="mt-3 text-sm leading-7 text-gray">Prepare the work context and requested boundaries for an access review.</p></header><PermissionRequestPreparation key={initialPermissionKey} initialPermissionKey={initialPermissionKey}/></div></AdminShell>;
}
