// Assessment only: never accept credentials or response bodies here.
export function assessClientAccess(report) {
  const fixtures = report.fixtures?.length === 2 && report.fixtures.every(row => row.created && row.authenticated && row.active_client_profile && row.self_profile?.visible);
  const own = report.writes?.find(row => row.operation === "client_own_profile");
  const other = report.writes?.find(row => row.operation === "client_other_profile");
  const protectedFields = report.writes?.find(row => row.operation === "client_protected_fields");
  const cross = report.cross_client?.find(row => row.table === "profiles");
  const cleanup = report.cleanup?.length === 2 && report.cleanup.every(row => row.removed && row.profile_removed);
  const verified = Boolean(fixtures && own?.changed && own.http >= 200 && own.http < 300
    && other && !other.changed && other.http >= 200 && other.http < 500
    && protectedFields?.http === 403 && protectedFields.code === "42501" && !protectedFields.changed
    && cross?.positive_control && cross.denied && cleanup);
  const failed = report.failure || !verified || report.writes?.some(row => row.http >= 500)
    || report.cross_client?.some(row => row.denied === false)
    || (report.invoice_gateway?.available && !report.invoice_gateway.smoke_verified);
  // These checks do not establish all business/organization policies or grants.
  return { profile_update_verified: verified, verification_status: failed ? "failed" : "partial" };
}
