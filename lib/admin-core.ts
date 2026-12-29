import { cache } from "react";
import { createClient } from "@/lib/supabase/server";
import { authorizeGlobalPermission, permissionRoleKeys, type PermissionGrant } from "./access-policy";

// Share the signed-in identity read between the Admin layout and page for this
// render. React scopes this cache to the request; it never persists an identity
// or permission decision across visitors.
export const getAdminSession = cache(async () => {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  return { supabase, user };
});

const adminAccessFor = cache(async (permissionKey: string) => {
  const { supabase, user } = await getAdminSession();
  if (!user) return { supabase, user: null, profile: null, allowed: false };

  const { data: profile } = await supabase
    .from("profiles")
    .select("id,full_name,email,role,department_id,relationship_type,employment_status,suspended_at")
    .eq("id", user.id)
    .maybeSingle();

  const allowed = await authorizeGlobalPermission(profile, permissionKey, async () => {
    const [roleResult, grantResult] = await Promise.all([
      supabase.from("role_permissions").select("permission_key").in("role_key", permissionRoleKeys(profile?.role)).eq("permission_key", permissionKey).limit(1),
      supabase.from("permission_grants").select("permission_key,scope_type,starts_at,expires_at,revoked_at,grant_type").eq("user_id", user.id).eq("permission_key", permissionKey).eq("scope_type", "global").is("revoked_at", null),
    ]);
    // An unavailable grant source must not silently erase a valid role grant,
    // and an unavailable role source must not invent role authority.
    return {
      roleAllowed: !roleResult.error && Boolean(roleResult.data?.length),
      grants: grantResult.error ? [] : (grantResult.data ?? []) as PermissionGrant[],
    };
  });
  return { supabase, user, profile, allowed };
});

export function requireAdminAccess(permissionKey = "admin.view") {
  return adminAccessFor(permissionKey);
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
