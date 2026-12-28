export type AccessProfile = {
  role: string | null;
  employment_status?: string | null;
  suspended_at?: string | null;
};

export type PermissionGrant = {
  permission_key: string;
  scope_type: string;
  starts_at: string;
  expires_at: string | null;
  revoked_at: string | null;
  grant_type: string;
};

type PermissionEvidence = {
  roleAllowed: boolean;
  grants: PermissionGrant[];
};

export type ApplicationRole = "super_admin" | "admin" | "staff" | "client";

export function applicationRole(value: string | null | undefined): ApplicationRole | null {
  switch (value) {
    case "super_admin": case "founder": return "super_admin";
    case "admin": case "ceo": return "admin";
    case "staff": case "lead": case "contractor": return "staff";
    case "client": return "client";
    default: return null;
  }
}

export function permissionRoleKeys(value: string | null | undefined): string[] {
  const canonical = applicationRole(value);
  return canonical && value ? [...new Set([value, canonical])] : [];
}

export function isActiveProfile(profile: AccessProfile | null): profile is AccessProfile {
  return Boolean(profile && !profile.suspended_at && profile.employment_status === "active");
}

// This check authorizes global operations only. Project/department/organization
// scopes and consumable/conditional grants require their own database contracts.
export async function authorizeGlobalPermission(
  profile: AccessProfile | null,
  permission: string,
  load: () => Promise<PermissionEvidence>,
  now = Date.now(),
): Promise<boolean> {
  if (!isActiveProfile(profile) || !permission || !Number.isFinite(now)) return false;
  // Client-facing operations use their own tenant-scoped authorization paths.
  const role = applicationRole(profile.role);
  if (!role || role === "client") return false;
  if (role === "super_admin") return true;
  if (role === "admin" && permission === "admin.view") return true;
  try {
    const { roleAllowed, grants } = await load();
    if (roleAllowed) return true;
    return grants.some(grant => {
      if (grant.permission_key !== permission || grant.scope_type !== "global" || grant.revoked_at) return false;
      // No application-side emulation of an atomic one-time grant consumption.
      if (["one_time", "one-time", "conditional"].includes(grant.grant_type)) return false;
      const start = Date.parse(grant.starts_at);
      const expiry = grant.expires_at === null ? Infinity : Date.parse(grant.expires_at);
      return Number.isFinite(start) && start <= now && expiry > now;
    });
  } catch {
    return false;
  }
}
