import { createClient } from "@/lib/supabase/server";

export async function requireAdminAccess(permissionKey = "admin.view") {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return { supabase, user: null, profile: null, allowed: false };

  const { data: profile } = await supabase
    .from("profiles")
    .select("id,full_name,email,role,department_id,employment_status")
    .eq("id", user.id)
    .maybeSingle();

  if (!profile) return { supabase, user, profile: null, allowed: false };
  if (profile.employment_status && profile.employment_status !== "active") return { supabase, user, profile, allowed: false };

  if (profile.role === "founder") return { supabase, user, profile, allowed: true };
  if (permissionKey === "admin.view" && profile.role === "ceo") return { supabase, user, profile, allowed: true };

  const [roleResult, grantResult] = await Promise.all([
    supabase.from("role_permissions").select("permission_key").eq("role_key", profile.role ?? "").eq("permission_key", permissionKey).maybeSingle(),
    supabase.from("permission_grants").select("id").eq("user_id", user.id).eq("permission_key", permissionKey).eq("scope_type", "global").is("revoked_at", null).or(`expires_at.is.null,expires_at.gt.${new Date().toISOString()}`).maybeSingle(),
  ]);

  return { supabase, user, profile, allowed: Boolean(roleResult.data || grantResult.data) };
}

export async function getAdminOverview() {
  const { supabase, allowed } = await requireAdminAccess();
  if (!allowed) return null;
  const tables = [
    ["projects", "Projects"],
    ["profiles", "People"],
    ["inquiries", "Open enquiries"],
    ["invoices", "Invoices"],
    ["support_cases", "Support cases"],
    ["permission_requests", "Permission requests"],
  ] as const;
  const counts = await Promise.all(tables.map(async ([table, label]) => {
    const { count } = await supabase.from(table).select("id", { count: "exact", head: true });
    return { label, count: count ?? 0 };
  }));
  return counts;
}
