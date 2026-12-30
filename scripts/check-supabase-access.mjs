import { spawnSync } from "node:child_process";
import { pathToFileURL } from "node:url";

const tables = ["services", "profiles", "permission_grants", "projects", "proposals", "agreements", "invoices", "client_organizations"];

// Read-only diagnostics. Credentials travel through curl stdin so they do not
// appear in shell history or process arguments. Never return response bodies.
function request(base, key, path) {
  const url = new URL(path, base);
  const result = spawnSync("curl", ["--silent", "--show-error", "--max-time", "20", "--config", "-", "--write-out", "\n%{http_code}"], {
    input: [
      `url = ${JSON.stringify(url.href)}`,
      `header = ${JSON.stringify(`apikey: ${key}`)}`,
      `header = ${JSON.stringify(`Authorization: Bearer ${key}`)}`,
    ].join("\n"),
    encoding: "utf8",
    maxBuffer: 1024 * 1024,
  });
  if (result.status !== 0) return { http: null, error: "transport_failure", empty: false };
  const separator = result.stdout.lastIndexOf("\n");
  const http = Number(result.stdout.slice(separator + 1));
  let body;
  try { body = JSON.parse(result.stdout.slice(0, separator)); } catch { /* Never emit a raw response. */ }
  const rawCode = body?.error_code ?? body?.code;
  // Keep only codes needed for this diagnosis; arbitrary provider text can
  // contain sensitive data and is deliberately excluded.
  const error = ["user_not_found", "no_authorization", "not_admin", "bad_jwt", "42501", "42703", "PGRST301", "PGRST302", "PGRST205"].includes(rawCode) ? rawCode : null;
  return { http, error, empty: Array.isArray(body) && body.length === 0 };
}

export function checkAccess(env = process.env, send = request) {
  const bindings = {
    project_url: Boolean(env.NEXT_PUBLIC_SUPABASE_URL),
    service_key: Boolean(env.SUPABASE_SERVICE_ROLE_KEY),
    database_url: Boolean(env.DATABASE_URL || env.SUPABASE_DB_URL),
    management_token: Boolean(env.SUPABASE_ACCESS_TOKEN),
  };
  if (!bindings.project_url || !bindings.service_key) return { ok: false, bindings, diagnosis: "missing_api_binding" };
  let base;
  try { base = new URL(env.NEXT_PUBLIC_SUPABASE_URL); } catch { return { ok: false, bindings, diagnosis: "invalid_project_url" }; }
  if (base.protocol !== "https:" || base.username || base.password || base.search || base.hash) return { ok: false, bindings, diagnosis: "invalid_project_url" };
  const key = env.SUPABASE_SERVICE_ROLE_KEY;
  // A known nonexistent ID checks Auth administrator authorization without
  // enumerating accounts. Only its status/code is retained.
  const identity = send(base, key, "/auth/v1/admin/users/00000000-0000-0000-0000-000000000000");
  const adminIdentityVerified = identity.http === 404 && identity.error === "user_not_found";
  const reads = tables.map(table => {
    const result = send(base, key, `/rest/v1/${table}?select=id&limit=0`);
    return { table, http: result.http, code: result.error, select_verified: result.http === 200 && result.empty };
  });
  const ok = adminIdentityVerified && reads.every(result => result.select_verified);
  const denied = reads.filter(result => result.code === "42501").length;
  return {
    ok, bindings,
    admin_identity_verified: adminIdentityVerified,
    identity_check: { http: identity.http, code: identity.error },
    reads,
    diagnosis: ok ? "checked_reads_available" : adminIdentityVerified && denied > 0 ? "valid_admin_credential_database_access_denied" : "access_not_established",
    note: "Checks administrator authorization and zero-row SELECT only. Does not verify writes, RLS tenant isolation, RPC authorization, or SQL management access. Makes no application or schema changes.",
  };
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const result = checkAccess();
  console.log(JSON.stringify(result, null, 2));
  if (!result.ok) process.exitCode = 1;
}
