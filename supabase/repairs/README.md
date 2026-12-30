# Reviewed access repairs

`001_profiles_self_update.sql` targets the exact `profiles_self_update` policy supplied through the user's SQL Editor inventory. That policy reads `profiles` inside its own UPDATE check, reproducing PostgreSQL `42P17` in the isolated fixture.

Run the entire SQL file in Supabase SQL Editor as the default `postgres` role. It checks the known policy, table shape, existing authority-helper metadata and repair-object identities. A changed policy or name collision aborts the transaction instead of overwriting new restrictions. Lock/statement timeouts also abort without partial application. It makes no profile-record updates.

The repair removes the recursive role comparison and replaces that field protection with BEFORE and AFTER OLD/NEW guards. Ordinary `authenticated` writes may change `full_name` and `username`; the database stamps `updated_at`. Other columns, including role, relationship, department, employment/suspension, email, IDs and creation evidence, require a trusted backend/owner operation. The AFTER check catches changes made by later BEFORE triggers. Active-account checks use a narrowly scoped, owner-executed helper that reads only the caller's profile. Existing owner/backend privileges, table grants, SELECT policy and existing helper definitions are preserved.

No broad-grant or V9 client-model candidate is part of this repair. This does not establish full role-management governance, other-table RLS, INSERT/DELETE permissions, unified clients or provider workflows. Those remain in the blueprint.

Eighteen isolated PostgreSQL tests reproduce the original error and check successful name/username edits, protected fields, atomic failures, other-client/staff boundaries, inactive/suspended accounts, canonical/legacy roles, timestamp control, trigger ordering, grant/helper preservation, repeat application and policy-drift refusal.

After the user reported successful SQL Editor execution of the first repair, live checks no longer returned the recursive-policy error but exposed a separate missing contact UPDATE grant. All disposable test accounts and profiles were removed.

`002_profile_contact_update_grant.sql` is the reviewed follow-up, subsequently applied by the user through SQL Editor. It requires RLS, the exact repaired row policy and both enabled profile guards, then grants UPDATE on **only `full_name` and `username` to `authenticated`**. It adds no table-level UPDATE, protected-column privileges or service/anonymous access. Twenty-one focused PostgreSQL tests pass, including the missing-grant reproduction and successful contact edits under these column privileges.

The subsequent live recheck passed: own full name and username changes persisted, the other known-existing test profile stayed hidden and unmodified, and self-deactivation was rejected. Both accounts and profiles were removed. The sanitized report records `profile_update_verified: true` and overall `partial`, because business/organization boundaries still need fixtures. `node scripts/verify-client-access.mjs --live-fixtures` can repeat these explicitly authorized disposable-account checks; it does not attempt live role elevation.

## API-role structural privileges

The user-supplied SQL Editor table-privilege export showed `anon`, `authenticated`, and `service_role` holding `REFERENCES`, `TRIGGER`, and `TRUNCATE` across 44, 86, and 88 `public` relations respectively. `TRUNCATE` bypasses RLS; the other two privileges are for schema operations and are not required by ordinary app queries. [Repair 004](004_revoke_api_role_structural_privileges.sql) revokes only those three privileges from those three API roles on current `public` relations. It does not change `SELECT`, `INSERT`, `UPDATE`, `DELETE`, storage grants or policies. It checks the uploaded counts before applying and aborts if privileges remain through another grant path. The user reports that the SQL Editor run completed successfully; the repair's in-transaction postcheck confirmed no effective structural privileges remained for these roles on current public relations. A fresh API access check still passes. The full RLS/index/default-privilege inventory is still missing.

The isolated PostgreSQL test verifies the exact baseline, unchanged data grants/RLS, removal of the structural privileges, repeat application, drift refusal and the `postgres` execution guard.

## Issued client invoice reads

`003_client_invoice_read_api.sql` is an additive read-only API for the portal. The user reports installing it; live verification is deferred while application structure is prioritized. It checks account state, issued records and individual/active-organization ownership, and returns bounded client-facing billing details with exact decimal balances. It preserves existing policies, table grants and finance writes. Its schema/owner/function preconditions abort on incompatible state. See [the full contract and validation limits](../../docs/INVOICES.md).

The portal calls this RPC and fails explicitly if it is unavailable. The user reports successful installation and has asked to defer further SQL wiring and live rechecks while application structure is built. At the dedicated integration pass, the prepared disposable-account verifier can check API availability without creating financial records. Full ownership and payment/provider acceptance remain separate from empty-account checks.
