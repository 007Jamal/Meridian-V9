import { createClient } from "@/lib/supabase/server";
import { applicationRole, authorizeGlobalPermission, isActiveProfile, permissionRoleKeys, type PermissionGrant } from "./access-policy";
import { adminOverviewCount } from "./admin-overview-policy";

export async function requireAdminAccessMany(permissionKeys: string[]) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  const keys = [...new Set(permissionKeys.filter(key => typeof key === "string" && key.length > 0))];
  const denied = new Map(keys.map(key => [key, false]));
  if (!user) return { supabase, user: null, profile: null, allowed: denied };

  const { data: profile } = await supabase
    .from("profiles")
    .select("id,full_name,email,role,department_id,relationship_type,employment_status,suspended_at")
    .eq("id", user.id)
    .maybeSingle();

  const role = applicationRole(profile?.role);
  const pending = keys.filter(key => isActiveProfile(profile) && role && role !== "client" && role !== "super_admin" && !(role === "admin" && key === "admin.view"));
  let rolePermissions = new Set<string>();
  let grants: PermissionGrant[] = [];
  if (pending.length) {
    const roleKeys = permissionRoleKeys(profile?.role);
    const [roleResult, grantResult] = await Promise.all([
      roleKeys.length
        ? supabase.from("role_permissions").select("permission_key").in("role_key", roleKeys).in("permission_key", pending)
        : Promise.resolve({ data: [], error: null }),
      supabase.from("permission_grants").select("permission_key,scope_type,starts_at,expires_at,revoked_at,grant_type").eq("user_id", user.id).in("permission_key", pending).eq("scope_type", "global").is("revoked_at", null),
    ]);
    if (!roleResult.error) rolePermissions = new Set((roleResult.data ?? []).map(row => row.permission_key));
    if (!grantResult.error) grants = (grantResult.data ?? []) as PermissionGrant[];
  }
  const allowed = new Map<string, boolean>();
  await Promise.all(keys.map(async key => {
    allowed.set(key, await authorizeGlobalPermission(profile, key, async () => ({
      roleAllowed: rolePermissions.has(key),
      grants: grants.filter(grant => grant.permission_key === key),
    })));
  }));
  return { supabase, user, profile, allowed };
}

export async function requireAdminAccess(permissionKey = "admin.view") {
  const access = await requireAdminAccessMany([permissionKey]);
  return { ...access, allowed: access.allowed.get(permissionKey) ?? false };
}

export async function getAdminOverview(supabase: Awaited<ReturnType<typeof createClient>>) {
  const tables = [
    ["projects", "Projects"],
    ["profiles", "People"],
    ["inquiries", "Open enquiries"],
    ["invoices", "Invoices"],
    ["support_cases", "Support cases"],
    ["permission_requests", "Permission requests"],
  ] as const;
  const counts = await Promise.all(tables.map(async ([table, label]) => {
    const result = await supabase.from(table).select("id", { count: "exact", head: true });
    return adminOverviewCount(label, result);
  }));
  return counts;
}
