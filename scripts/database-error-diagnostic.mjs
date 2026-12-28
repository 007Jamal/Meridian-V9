// Return only fixed categories and bounded SQL object identifiers. Never retain
// arbitrary provider error messages, response bodies, credentials or row data.
export function classifyDatabaseError(message) {
  if (typeof message !== "string") return null;
  const permission = message.match(/^permission denied for (table|schema|sequence|function) "?([A-Za-z_][A-Za-z0-9_]{0,62})"?(?:\(\))?$/);
  if (permission) return { kind: "object_privilege_denied", object_type: permission[1], object_name: permission[2] };
  if (message === 'new row violates row-level security policy for table "profiles"') return { kind: "profile_rls_check_denied" };
  const guards = new Map([
    ["Profile update is not permitted.", "profile_actor_denied"],
    ["Account access is unavailable.", "profile_account_inactive"],
    ["Protected account fields require an authorized administrative operation.", "profile_protected_field_denied"],
  ]);
  return guards.has(message) ? { kind: guards.get(message) } : null;
}
