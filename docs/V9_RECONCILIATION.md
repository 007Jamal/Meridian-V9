# V9 reconciliation

The working base is `007Jamal/Meridian-V9`, upstream `main` commit `fe07fbf53ea13644828a6ccd7a7a027d1895547c`, on local branch `work/reconcile-v9`. It directly descends from the original workspace base `53cc6b7a1f95f9140d21ff506b026775960516ab`. Upstream changed 34 paths; five tracked paths overlapped the independently developed work. The original `/workspace/Meridian-Solutions` checkout remains intact.

## Decisions

- The user explicitly chose V9's four-role model: `super_admin`, `admin`, `staff`, `client`. Application checks accept legacy aliases during reconciliation. Existing users, IDs and database roles were not rewritten.
- Retain V9's environment resolver/legacy key support, scoped proxy, response-bound callback cookies, hard-navigation logout, Admin layout authentication, 404 boundaries, canonical www hostname and development-only CSP/HSTS behavior.
- Retain the independently developed password/recovery/invite flows, active-account and permission checks, business write validation, proposal workspace, client commercial review, exact/versioned acceptance candidate and regression suites.
- Merge the callback contract explicitly: bare provider URLs plus a short-lived destination cookie, then response-bound session cookies and a fresh request for account/role routing. Do not reintroduce a query-bearing provider redirect that conflicts with exact redirect allowlists.
- Preserve upstream `fixlog.md` and append reconciliation evidence. The earlier missing-fix-log finding applied only to the original checkout; V9 supplies the file.
- Keep SQL imports as unapplied review candidates. See [migration findings](../supabase/MIGRATION_REVIEW.md). No schema, policy, broad grant, account promotion, real payment or email operation is authorized by the contents of a repository document alone.

## Remaining application work

Verification passed: 51 unit tests, 17 isolated PostgreSQL tests, 15 browser tests, TypeScript and production build. The PostgreSQL runner was corrected to wait for the image's final TCP listener instead of its initialization-only socket. All test-owned servers/containers were cleaned up. Callback cookie tests use the canonical `super_admin` application role and a simulated provider; no real sign-in mail or role assignments were created during integration.

The architecture note still governs product scope, with the user-approved V9 role model superseding its older role labels. V9 adds authentication, configuration, specs and error-page improvements; it is not a completed commercial/delivery platform. The [implementation blueprint](IMPLEMENTATION_BLUEPRINT.md) remains the delivery backlog.

The target unified client model must be mapped to existing profile/organization ownership before changing business foreign keys or portal reads. Live recursive profile UPDATE policies, staff assignment boundaries and remaining table/routine permissions still need baseline recovery. Existing read access and client-test evidence are retained under `supabase/baseline/`; they are historical verification results, not a claim that integration changed the database.
