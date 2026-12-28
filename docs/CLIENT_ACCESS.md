# Client access verification

Live evidence is recorded in [the sanitized report](../supabase/baseline/client-access-verification.json). `scripts/verify-client-access.mjs --live-fixtures` creates two disposable, email-confirmed Auth accounts without sending mail. Credentials stay in memory and curl stdin. A temporary cleanup journal contains only test account IDs. Cleanup checks the run marker before deleting each test-owned account and verifies that its profile was removed. Never use existing customer accounts as fixtures.

## Confirmed live behavior

- Anonymous reads of profiles, projects, proposals, agreements, invoices, permission grants and client organizations are denied at the table privilege boundary.
- New accounts receive active `client` profiles. Both test clients could read their own profile.
- One test client could not read the other test client's known-existing profile. The service connection supplied the positive control.
- After both user-applied SQL repairs, a client successfully saved their own full name and username (HTTP 204); the service readback independently confirmed both new values. No recursive-policy error occurred.
- A name update targeting the other known-existing test profile changed no row. The positive-control profile remained unchanged.
- A protected self-deactivation attempt returned HTTP 403 / `42501`, and the account remained active. Under the narrow column grant, this denial is enforced at the privilege boundary; it does not independently exercise every trigger-protected field live. Broader field/trigger cases are covered by isolated PostgreSQL tests.
- The backend service credential cannot update a test profile: HTTP 403 / `42501`, consistent with the supplied SQL grant inventory and SELECT-only repair.
- Both accounts and their profiles from the successful recheck were removed, as were all prior verification fixtures. No cleanup journal remains. Existing customer records were not modified. No recovery mail, notifications or financial operations were invoked.

## Outstanding database work

The user supplied the real policy metadata and reported applying both the [targeted policy repair](../supabase/repairs/001_profiles_self_update.sql) and [two-column UPDATE grant](../supabase/repairs/002_profile_contact_update_grant.sql). The first replaces a recursive check with account-field guards; the second grants `authenticated` UPDATE only on `full_name` and `username`, after requiring the reviewed row policy and both enabled guards. Twenty-one focused PostgreSQL tests pass. The successful live recheck at `2026-12-26T19:01:26.724Z` establishes the contact-write and cross-profile boundaries listed above. The sanitized report records `profile_update_verified: true`; its overall `partial` status deliberately preserves the remaining business/organization verification work. All 59 unit tests pass.

Historical failures were `42P17` before the policy repair and `42501` for every profile write before the contact grant. The [pre-grant report](../supabase/baseline/profile-contact-grant-before.json) preserves the latter diagnosis without credentials or customer rows.

The [supplied policy inventory](../supabase/baseline/profile-policy-inventory.json) records the known policy expressions and helper security metadata. Helper bodies, other deployed policies and business transactions still require baseline recovery. Do not remove RLS, grant broad access, or change function security modes blindly.

No foreign project, proposal, agreement, invoice, grant or organization record was visible to the service connection during the positive-control reads. Cross-client isolation for those resources remains unverified live. The isolated commercial PostgreSQL suite checks representative individual ownership, organizations, revocation, inactive accounts, state/version conflicts, audit atomicity and history RLS; its fixture is not the deployed schema.

## Project and invoice follow-up

The fresh disposable-client run at `2026-12-26T19:39:08.401Z` checked actual authenticated reads even with no positive-control business row available. Client project SELECT returned 200/empty. A project title UPDATE with the impossible non-null-primary-key filter `id IS NULL` returned 204. This establishes neither a permitted actual write nor correct row/column ownership. Client invoice SELECT and the equivalent description UPDATE both returned 403/42501, explicitly identifying missing table privileges on `invoices`. Backend UPDATE probes were denied on both tables. Anonymous SELECT remains denied. No business record was changed; both test accounts/profiles were removed.

Invoice read access is a confirmed blocker. Do not grant authenticated SELECT before reviewing deployed ownership/visibility policies and sensitive column privileges. The [read-only catalog inventory](../supabase/baseline/project-invoice-access-inventory.sql) collects table/column grants, RLS expressions, authorization-helper metadata and trigger identities without business rows or function/trigger argument source. It executes successfully in isolated PostgreSQL. Actual deployed output and representative individual/organization/issued/draft/assignment fixtures are still needed for full access signoff. The service API cannot execute catalog SQL.

The user subsequently returned all seven [project/invoice policy expressions](../supabase/baseline/project-invoice-policy-inventory.json). Invoice SELECT allows direct client ownership or `finance.manage` but lacks issued/account/organization conditions. Project SELECT delegates part of its behavior to unrecovered `is_project_member`/`is_project_client` definitions. The [invoice read API](INVOICES.md) supplies a controlled, bounded portal read path without granting table access or changing existing policy/helper definitions. The user reports installing its [003 script](../supabase/repairs/003_client_invoice_read_api.sql). Live rechecks are deferred under the structure-first instruction. Legacy direct-table rules remain unverified. The invoice increment passed 17 new database cases, 38 maintained database checks, 69 unit tests and 20 browser tests, with TypeScript/build. At the integration pass, disposable-client smoke checks can verify RPC availability and missing-record behavior; these cannot replace actual owner/organization fixtures.

The app now distinguishes invoice query errors from empty data and 404. If dependent items/payments/receipts/project/milestone reads fail, it withholds incomplete totals and payment controls. Offline authenticated browser coverage checks these boundaries; this UI handling does not repair live privileges or establish payment-provider correctness.

INSERT/DELETE grants, live inactive-account/organization membership/revocation cases, business write transactions, all deployed policy definitions and real client commercial responses still require baseline recovery and dedicated staging fixtures. The service API key does not provide SQL catalog management access.
