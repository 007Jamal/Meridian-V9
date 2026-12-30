# Meridian Solutions — Fix Log

Every fix is logged **before** the change (problem + evidence) and **after** the change
(result + how it was verified). Newest phase first.

Status legend: `PLANNED` · `APPLIED` · `VERIFIED` · `NEEDS-DB` (requires live Supabase) · `NEEDS-RECHECK` (evidence is historical) · `NEEDS-OWNER` (external credential status) · `STALE—DO NOT RUN` · `OPEN`

## Phase 294 — Parallelize independent Portal communication scope reads

### CORE-277 — Remove one sequential scope round trip for project-filtered conversations

- **Before:** `communicationScope(true)` fetched conversation memberships, then active organization memberships, then client-owned projects. Membership and organization scope are independent after account validation, but were awaited serially.
- **Change:** for requests that require project scope, run the bounded membership query and validated organization-scope lookup concurrently. The project query still waits for organization validation. For an unfiltered request with no active conversation membership, preserve the existing early return and skip organization/project queries.
- **Result:** `VERIFIED` locally. TypeScript passes, `npm test` passes 306/306, and the project-message scope browser test passes 1/1 against a rebuilt offline app. The change removes one serial dependency from the project-filtered scope path, but no production p95 or live database benchmark was run. No ownership predicate or query bound changed; no SQL, UI or live database operation was performed.

## Phase 291 — Add isolated Bachs webhook signature verification

### CORE-274 — Verify Bachs timestamped webhook signatures from the exact raw body

- **Before:** the shared settlement contract accepted normalized Bachs event facts, but the repository had no provider-specific signature verifier. Official Bachs docs specify V2 `t=...,v1=...` and legacy timestamp/signature headers, HMAC-SHA256 over `timestamp.raw_body`, up to 300 seconds of timestamp tolerance, and multiple V2 signatures during rotation.
- **Change:** added `lib/bachs-webhook-policy.ts` with the preferred V2 verifier, legacy V1 compatibility, constant-time digest comparison, timestamp freshness, strict header parsing, and a 64 KiB bounded streaming UTF-8 reader. Added isolated policy tests. Documented the implemented boundary in the provider evaluation and blueprint.
- **Result:** `VERIFIED` locally: focused Bachs policy tests pass 6/6, the full unit suite passes 299/299, and `npm run typecheck` passes. This helper authenticates a delivery only. There is no event parser, mounted webhook route, durable inbox/deduplication, trusted attempt lookup, or atomic settlement. No Bachs credentials or payment operation were used.
- **Source:** [Bachs webhook setup and verification](https://docs.bachs.io/guides/webhooks/overview), retrieved 2026-12-30.

## Phase 292 — Normalize exact Bachs collection success events

### CORE-275 — Keep non-exact Bachs collection outcomes out of settlement

- **Before:** signature verification produced an authenticated body, but there was no Bachs event parser to enforce event identity, organization scope, reference presence, successful payment state or exact currency precision before the shared settlement contract.
- **Change:** added `verifyBachsCollectionWebhook`, which verifies the signature then validates the documented event ID/type/timestamp and configured organization. It normalizes only `SUCCEEDED` collections with a valid reference and a configured currency fraction scale, preserves the Bachs event ID for durable delivery idempotency, and allows nullable `charge_id` without substituting it for the event identity. `ACCEPTED`, `OVERPAID`, absent references and unknown currency precision fail closed.
- **Result:** `VERIFIED` locally: focused Bachs policy tests pass 8/8, the full unit suite passes 301/301, `npm run typecheck` passes, and `git diff --check` is clean. The normalizer does not query attempts, write webhook events, deduplicate in storage, call Bachs APIs or settle invoices. No live provider or database operation occurred.
- **Source:** [Bachs `collection.succeeded` event](https://docs.bachs.io/guides/webhooks/events/collection-succeeded), retrieved 2026-12-30.

## Phase 293 — Add a guarded Bachs checkout client

### CORE-276 — Prepare provider checkout without bypassing payment-attempt idempotency

- **Before:** Bachs webhook validation and event normalization existed, but there was no server-side Bachs checkout request contract. Public docs require one-off prices as exact decimal strings, recommend `Idempotency-Key` on POSTs, and warn that network/5xx outcomes may be uncertain.
- **Change:** added `lib/bachs-provider-client.ts`, which posts raw-amount checkout sessions to fixed sandbox/live origins, requires environment-matching key prefixes and exact amount/currency precision, requires same-origin HTTPS success/cancel URLs, sends a caller-supplied stable idempotency key and merchant reference, bounds response reads, validates the checkout response and allows redirects only to Bachs' hosted checkout domain. Network and 5xx outcomes return `uncertain`; there is no automatic retry or fallback checkout. Added mock-fetch coverage and updated the provider evaluation/blueprint.
- **Result:** `VERIFIED` locally: focused Bachs client tests pass 5/5, the full unit suite passes 306/306, `npm run typecheck` passes, and `git diff --check` is clean. The module has no route caller and no credential was used. A durable payment attempt/idempotency record must exist before a real request; uncertain operations still require reconciliation, and no real Bachs sandbox or production call was made.
- **Sources:** [Bachs checkout session API](https://docs.bachs.io/api-reference/payments/create-checkout-session), [one-off pricing](https://docs.bachs.io/guides/checkout/adhoc-pricing), and [idempotency](https://docs.bachs.io/guides/idempotency), retrieved 2026-12-30.

## Phase 290 — Constrain notification email destinations

### CORE-273 — Reuse the Portal allowlist for outgoing notification links

- **Before:** in-app notification rendering passed stored actions through `safeNotificationPath`, but the email worker appended `action_url` directly to outgoing text. A stored external or unsupported destination could therefore be mailed even though the Portal suppressed it. The message builder also emitted literal backslash-n sequences.
- **Change:** added `safeNotificationEmailAction` to the existing pure Portal communication policy. The dispatcher now accepts only allowlisted Portal paths, discards query strings, and rebuilds links using `SITE_URL` after validating a clean HTTPS origin. Email text uses actual line breaks. Added tests for valid paths, external/script/admin/path-manipulation cases, query stripping and origin validation.
- **Result:** `VERIFIED` locally: `npm test` passes 293/293 and `npm run typecheck` passes. No live email was sent, no database or UI behavior changed, and no production SQL was applied.

## Phase 289 — Add a provider-neutral settlement boundary

### CORE-272 — Share verified payment matching across Paystack and Bachs

- **Before:** Paystack settlement validation was provider-specific. Bachs had a provider evaluation and could not share the normalized exact-match/atomic-store contract, even though no Bachs merchant account or sandbox result is verified.
- **Change:** added `lib/payment-settlement-service.ts` with a provider-bound trusted-attempt lookup, provider/event pairing (`paystack` + `charge.success`, `bachs` + `collection.succeeded`), bounded event identity, and exact reference/amount/currency checks before an atomic adapter call. The Paystack wrapper preserves its current input shape. Added offline tests for the Bachs normalized boundary, cross-provider attempt denial, invalid events and unavailable outcomes; updated the provider evaluation and implementation blueprint.
- **Result:** `VERIFIED` locally: `npm test` passes 290/290 and `npm run typecheck` passes. No live provider request, database mutation, UI work or production SQL occurred. Bachs raw-body signature verifier/event parser/client, trusted-attempt adapter, durable event uniqueness and atomic settlement transaction remain unimplemented; this is not an active Bachs integration.

## Phase 288 — Verify asynchronous notification claim concurrency

### CORE-271 — Prove one-time delivery claims and finalization under PostgreSQL concurrency

- **Before:** the notification worker used conditional updates on `status` and `attempt_count` to claim deliveries, and compare-and-set finalization from `processing`. Offline route tests covered retry and stale outcomes, but the PostgreSQL row-lock behavior for overlapping workers lacked a focused contract test.
- **Change:** added `tests/database/notification-claim.test.mjs`. It starts an isolated, network-disabled, test-owned PostgreSQL container, overlaps two identical claim transactions, and checks that only one claims/increments the attempt. It also checks that only the first finalizer can update a processing delivery.
- **Result:** `VERIFIED` locally: focused tests pass 2/2 and `npm run test:database` passes 59/59. The test owns and removes its isolated container. No production schema, live Supabase data, UI or provider behavior changed. Live RLS, deployed API behavior, load capacity and end-to-end email delivery remain unverified.

## Phase 287 — Queue public-read SQL diagnosis and least-privilege repair

### DB-270 — Diagnose denied public reads, then test a scoped SQL repair

- **Before:** the supplied access inventory and zero-row public-key probes show `blog_posts` failing during `has_permission(text)` policy evaluation, while `services`, `team_profiles`, `testimonials`, `seo_redirects`, `payment_receipts`, and `bookings` are denied at table privilege checks. The inventory does not include policy predicates or the helper body, so a production grant or policy change cannot yet be scoped safely.
- **Plan for later SQL Editor run:** run the read-only [public read policy details query](supabase/baseline/public-read-policy-details.sql). Inspect the `has_permission(text)` definition for credential literals before sharing its output. Use the returned `USING`/`WITH CHECK` predicates and helper definition to prepare a separate least-privilege repair; preserve tenant/owner filters, and do not expose `payment_receipts` publicly without an explicit verified public predicate. Do not apply this diagnostic query as a repair.
- **Required isolated PostgreSQL tests before live application:** reproduce current anonymous denials; verify only intended published rows are visible to `anon`; verify draft/unpublished and private or cross-tenant rows remain hidden; verify `authenticated` access remains scoped; verify the helper’s execute grant is sufficient only if its body is safe for anonymous invocation; verify no write, delete, or structural privilege is added; and verify the repair rejects unexpected schema/policy drift and is repeatable. Record the exact test command and results before proposing the live repair.
- **Live verification after the user runs an approved repair:** repeat zero-row API probes for all seven affected relations, then use known published and unpublished controls to confirm row visibility and scope. A `200`/empty result alone verifies endpoint availability, not policy correctness. Keep all five currently passing anonymous reads passing and rerun `npm run check:supabase`.
- **Result:** `NEEDS-DB`. The detail query is prepared, but neither a public-read repair nor its tests have been applied/run against the live database. The user will run the SQL later; no production grants or policies changed in this phase.

## Phase 286 — Reconcile supplied role/policy inventory with live public reads

### DB-269 — Record access boundaries and detect public content permission failures

- **Before:** the sanitized table-grant report did not include RLS role or policy metadata. Repair 004 had been reported successful, and the service-role zero-row access check passed.
- **Plan:** analyze the user's complete `access_inventory` JSON, compare only zero-row public-key API probes for listed public-policy tables, and make no new grants until policy expressions and function behavior are recovered.
- **Result:** `VERIFIED` for the supplied role/access metadata and read-only API probes. RLS is enabled for all 88 public relations and forced for none; API roles have schema `USAGE` and no `CREATE`. Five expected public reads succeed. `blog_posts` fails with `42501` on `has_permission(text)` during policy evaluation; `services`, `team_profiles`, `testimonials`, `seo_redirects`, `payment_receipts`, and `bookings` fail at table privilege checks. The policy export omitted `qual`/`with_check`, so no additional production grant/policy change is safe yet. Evidence is summarized in `supabase/baseline/access-inventory-summary.json` and `supabase/baseline/STATUS.md`.

## Phase 285 — Apply and recheck API-role structural privilege repair

### DB-268 — Confirm public structural privileges are removed

- **Before:** Phase 284 recorded the user-supplied table-privilege baseline and a locally verified candidate; live application was still outstanding.
- **Plan:** use the exact guarded SQL candidate as the `postgres` role. Preserve data-operation grants, storage privileges and RLS. Rerun the safe Supabase API access check without requesting or printing customer rows.
- **Result:** user reports the SQL Editor returned “Success, no rows returned.” Repair 004 includes a transaction-ending postcheck that raises and rolls back if `anon`, `authenticated`, or `service_role` still has effective `REFERENCES`, `TRIGGER`, or `TRUNCATE` on a current public relation. `npm run check:supabase` passes again: admin credential check and all eight zero-row reads succeed. Full RLS/index/default-privilege inventory remains outstanding; this result does not certify client tenant isolation or write policy behavior.

## Phase 284 — Prepare a narrow repair for unsafe structural grants

### DB-267 — Remove API-role TRUNCATE/DDL privileges without broadening access

- **Before:** the user supplied 1,614 `table_privileges` rows for 88 public and 9 storage relations. `anon` had `REFERENCES`, `TRIGGER` and `TRUNCATE` on 44 public relations; `authenticated` on 86; `service_role` on all 88. The upload did not include RLS policies, default ACLs, indexes or grantors.
- **Plan:** preserve the sanitized counts, prepare a transaction-guarded repair limited to the three structural privileges on current `public` relations, and test that data-operation grants and RLS remain unchanged. Do not change storage, infer missing policy evidence or apply production SQL without a reachable authorized SQL session.
- **Result:** local isolated PostgreSQL verification passes 2/2 focused tests and the full database suite passes 57/57: exact-baseline preflight, data-grant/RLS preservation, structural-grant removal, repeatability, drift refusal and role guard. Candidate [repair 004](supabase/repairs/004_revoke_api_role_structural_privileges.sql) is staged but not applied to Supabase. See [the sanitized privilege summary](supabase/baseline/table-privilege-summary.json) and [repair notes](supabase/repairs/README.md). Live application and future default-privilege inventory remain `NEEDS-DB`.

## Phase 283 — Refresh live Supabase API baseline and retry SQL transport

### DB-266 — Record current API metadata and PostgreSQL connectivity evidence

- **Before:** the checked-in schema snapshot listed 88 entities and 18 RPCs. The configured `DATABASE_URL` had not produced a direct PostgreSQL session, so catalog/RLS/index/function-body inventory and production SQL remained unverified.
- **Plan:** refresh sanitized PostgREST metadata, rerun zero-row service-role reads, retry direct connections to the configured Supabase pooler after the environment restart, and rerun isolated SQL contract tests. Do not print credentials, retrieve customer rows, or apply production SQL without catalog evidence.
- **Result:** `VERIFIED` for metadata/API and local contracts: the refreshed snapshot lists 88 entities and 20 RPCs, including `meridian_client_invoices(p_id, p_page)` and `meridian_profile_actor_active()`; `npm run check:supabase` passes the Auth administrator check and all eight checked zero-row reads; `npm run test:database` passes 55/55 isolated PostgreSQL tests. `NEEDS-DB` for direct SQL: pooler DNS resolves, but connection attempts on ports 5432 and 6543 fail before authentication. No production SQL or data changes were made. Details are in `supabase/baseline/STATUS.md` and `docs/DATABASE_PERFORMANCE.md`; the evidence snapshot was pushed in commit `d264c58`.

## Phase 282 — Restore newest-first Fixlog order

### DOC-265 — Keep recent phases in descending order

- **Before:** Phases 276–281 appeared in ascending order even though the Fixlog header says newest first.
- **Plan:** reorder only these recent complete entries from highest phase number to lowest, preserving their contents and earlier history.
- **Result:** `VERIFIED` by reviewing the visible sequence 282 through 275 and running `git diff --check`.

## Phase 281 — Recheck local environment bindings

### ENV-264 — Validate required application configuration without reading secret values

- **Before:** dependency and database tests had run since the last environment-binding validation.
- **Plan:** run the repository's required-variable checker; do not print or inspect secret values.
- **Result:** `VERIFIED` locally: `npm run check:env` passes with nine required variables and the Supabase public key configured. This validates local app bindings, not Supabase connection or provider acceptance.

## Phase 280 — Recheck dependency advisories

### SEC-263 — Audit the current lockfile dependency tree

- **Before:** the last recorded npm audit predates the current browser and database verification checkpoint.
- **Plan:** run `npm audit --audit-level=low` against the checked-in lockfile without changing package versions.
- **Result:** `VERIFIED` locally: npm reports zero vulnerabilities. No dependency or lockfile files changed.

## Phase 279 — Recheck isolated database contracts

### QA-262 — Run candidate database policies and transactions locally

- **Before:** the prior full local database-contract result was not recorded at this checkpoint; live Supabase verification remains deferred.
- **Plan:** run `npm run test:database`, which launches test-owned PostgreSQL containers and applies only isolated candidate schemas. Do not connect to or mutate the live Supabase project.
- **Result:** `VERIFIED` locally: all 55 tests passed across commercial response transactions and idempotency, invoice scope/read isolation, profile-update recursion/field protection and grant-preserving repair behaviors. The database-contract runner removed its test-owned containers at completion. This is not evidence of deployed Supabase state.

## Phase 278 — Reconcile payment-provider evaluation into the blueprint

### DOC-261 — Keep the Bachs decision optional and evidence-bounded

- **Before:** the repository contained a public Bachs evaluation, but the main implementation order did not link its recommendation or the due-diligence gates. The user asked whether to consider it as a Paystack alternative.
- **Plan:** link the existing evaluation from the blueprint and state that merchant eligibility, exact settlement/payment options and sandbox acceptance remain unverified. Do not implement or enable Bachs checkout.
- **Result:** `VERIFIED` by checking the referenced evaluation exists and `git diff --check` is clean. No checkout, webhook, credential, schema, or provider behavior changed.

## Phase 277 — Repair stale browser acceptance fixtures

### QA-260 — Make preference failure and mobile navigation checks deterministic

- **Before:** the full production browser suite built successfully but passed 132/134 cases. The preference error case used a fixture account that returned a valid preference row. The mobile Admin navigation test could observe its loading shell before the page was ready, then matched responsive navigation summaries ambiguously.
- **Plan:** use an offline fixture account whose preference query returns a deliberate provider error; wait for the People page heading before asserting one mobile navigation summary. Do not change runtime behavior.
- **Result:** `VERIFIED`. Both previously failing browser cases pass after the fixture and readiness assertion changes. The full suite’s other 132 cases passed before this correction; the production build had succeeded. No runtime behavior changed.

## Phase 276 — Remove stale Next.js downgrade guidance

### DOC-259 — Keep deployment instructions aligned with the reviewed lockfile

- **Before:** `package.json` and `package-lock.json` pin Next.js 16.5.3, but README and the `upgrade-next-16-3.mjs` helper still pointed to 16.3.8. Running the documented helper would downgrade the app to an older, previously vulnerable release.
- **Plan:** remove the stale downgrade helper, document the current exact 16.5.3 pin and the safe future upgrade checks, align the blueprint and add a regression test that the manifest, lockfile and README agree.
- **Result:** `VERIFIED`. `npm test` passes all 286 tests, including the new exact-version regression test; `npm run typecheck` passes; and `git diff --check` is clean. No dependency files or app runtime code changed in this increment.

## Phase 275 — Extend the local public-route load sample

### PERF-258 — Exercise the capped route smoke tool at concurrency 10

- **Before:** the recorded local sample used 80 requests at concurrency 4 and did not show how the public routes behaved near the tool's configured cap.
- **Plan:** run 500 GET-only requests against the existing loopback production app at concurrency 10; make no writes and do not stop a server not started by this measurement.
- **Result:** `VERIFIED` locally. All 500 requests returned HTTP 200 in 13.873 seconds (36.04 requests/second). Route p95 ranged from 432 to 780 ms. Results and limits are recorded in `docs/DATABASE_PERFORMANCE.md`; this is not staging, authenticated, database/provider, or production capacity evidence.

## Phase 274 — Document the scheduler contract without choosing a host

### OPS-257 — Record notification dispatch requirements for deployment

- **Before:** the secret-protected queue endpoint had no scheduler declared, and the repository permits more than one Node host. A platform-specific cron config would assume both a host and plan.
- **Plan:** document the exact HTTPS request, secret handling, worker results, retry timing, stale-review behavior and staging gate in a host-neutral operations note. Link it from the deployment section and keep production scheduling disabled.
- **Result:** `VERIFIED` by documentation review and `git diff --check`. No host cron, credential, provider request, database change or deployment was added.

## Phase 273 — Recover stale notification delivery claims safely

### QUEUE-256 — Mark abandoned processing claims for manual review

- **Before:** a worker that stopped after claiming a delivery could leave it in `processing` indefinitely. Automatically returning it to `pending` could duplicate an email if Resend accepted it before the worker stopped.
- **Plan:** find processing rows older than 10 minutes in a bounded batch and conditionally move each unchanged claim to `failed` with a provider-outcome-unknown review note. Never retry these automatically. Surface only a fixed, safe operator message in Admin; do not show stored provider errors or IDs. Use existing columns only.
- **Result:** `VERIFIED` locally. All 285 unit tests pass, TypeScript and the production build pass, and focused dispatcher/Admin browser cases confirm stale claims enter manual review, the operator message appears, raw provider fields stay hidden, and recipient opt-out remains enforced. No live database mutation or email send occurred. Scheduler configuration, provider idempotency and staging worker recovery remain unverified.

## Phase 272 — Remove the blocking Portal unread-count lookup

### PERF-255 — Reuse the shell's background unread-count request

- **Before:** the Portal dashboard awaited an exact unread-notification count in its server render, even though `PortalShell` fetched the same count for its badge after navigation. This added a duplicate count query to the dashboard's critical path.
- **Plan:** remove the server-side count read and its unused loader, show the count from the shell's existing background request, and represent loading and unavailable states explicitly. Add browser coverage that the initial dashboard requests the count once.
- **Result:** `VERIFIED` locally. All 284 unit tests pass, TypeScript and the production build pass, and the focused dashboard browser case confirms one initial unread-count request plus the unavailable state. No database or provider mutations occurred. A measured end-user navigation latency improvement and staging behavior remain unverified.

## Phase 271 — Refresh the local public-route performance sample

### PERF-254 — Measure the current production build with bounded loopback GETs

- **Before:** `docs/DATABASE_PERFORMANCE.md` only had the first historical local sample, so it did not describe the latest production build.
- **Plan:** run the existing capped loopback-only smoke tool against a test-owned current production server, sampling the four public routes with 80 GETs at concurrency 4; stop only the process started for this measurement.
- **Result:** `VERIFIED` locally. All 80 requests returned HTTP 200 in 1.233 seconds (64.87 requests/second); route p95 was 52–107 ms. The test-owned server was stopped. This is not a controlled comparison, browser-rendering benchmark, database/RLS test, staging load test or production capacity result.

## Phase 270 — Evaluate Bachs as an optional payment provider

### PAY-253 — Record public integration and commercial requirements

- **Before:** Bachs had been raised as a possible Paystack alternative, but provider compatibility, webhook behavior, settlement and pricing had not been checked against public documentation.
- **Plan:** review Bachs' public product, payment method, fee, supported-business, webhook and refund documentation; record verified claims, limits and the sandbox acceptance boundary without creating credentials or wiring live checkout.
- **Result:** `VERIFIED` as public-document research only. Bachs documents an API sandbox, Nigerian payment methods and NGN settlement, signed raw-body webhooks, asynchronous refunds and the relevant business categories; published fees vary by method. Account-specific eligibility, live capability, rates, SLA and sandbox acceptance are unverified. Recommendation and sources are in `docs/PAYMENT_PROVIDER_EVALUATION.md`. No provider or database changes were made.

## Phase 269 — Add a safe Admin notification delivery queue view

### QUEUE-252 — Show bounded delivery status without provider secrets

- **Before:** Admin could review notification content and provider configuration presence, but had no view of persisted delivery state, attempt count or send timestamps.
- **Plan:** after an authenticated `notifications.manage` check, load one bounded page of delivery rows on the server and project only delivery/notification IDs, channel, status, attempt count and safe timestamps/provider label. Omit recipient addresses, body, metadata, provider message IDs and raw provider errors; provide no retry/send controls.
- **Result:** `VERIFIED` locally. The Admin governance browser case confirms the queue renders with pending delivery and sensitive fixture fields do not appear. All 284 unit tests, TypeScript, production build and four focused browser cases pass. No DB mutation or provider call occurred.

## Phase 268 — Space notification retries with persisted backoff

### QUEUE-251 — Select only provider retries whose delay has elapsed

- **Before:** definite provider failures below the five-attempt cap returned to `pending` and could be retried immediately by the next scheduled dispatch. That could amplify provider rate limits.
- **Plan:** derive queue eligibility from existing required `attempt_count` and `last_attempt_at` fields with bounded delays of 1 minute, 5 minutes, 30 minutes and 2 hours. Select first attempts separately; do not add columns or change data.
- **Result:** `VERIFIED` locally. The focused policy test checks all four cutoffs and invalid reference time; three offline dispatcher cases pass, including leaving a recent retry untouched. All 283 unit tests pass, TypeScript and the production build pass, and `git diff --check` is clean. No schema change or live provider call occurred. Scheduler availability and actual staging timing remain unverified.

## Phase 267 — Compare notification attempt count during claim

### QUEUE-250 — Reject stale pending-delivery selections

- **Before:** a worker's conditional claim checked `id` and `status = pending`, but not the attempt count it had selected. If another worker completed a fast provider rejection and restored `pending` before this claim reached the database, a stale worker could claim using an out-of-date count.
- **Plan:** include the selected `attempt_count` in the claim compare-and-set, so only the selected queue version can enter `processing` and increment its count.
- **Result:** `VERIFIED` locally. Both focused offline dispatcher cases pass, all 282 unit tests pass, TypeScript passes, and `git diff --check` is clean. The existing offline delivery fixture exercises the selected count through the conditional claim. No schema change or live notification was made.

## Phase 266 — Stop notification retries at the configured attempt limit

### QUEUE-249 — Mark a fifth definite provider rejection as terminal

- **Before:** the dispatcher selected pending deliveries only while `attempt_count < 5`, but after the fifth definite Resend rejection it wrote `pending`. That row was then skipped forever while appearing retryable.
- **Plan:** centralize the five-attempt limit, validate the count before claiming, retry definite provider failures only before the limit, and mark the fifth failure terminal. Add unit and offline route coverage using a synthetic HTTP 429; do not call the live provider.
- **Result:** `APPLIED`; local verification is in progress. The route now writes `failed` with `attempts_exhausted` on the fifth definite rejection and preserves retries below the limit. Live mail, durable backoff/scheduling and abandoned-processing recovery remain unverified.

## Phase 265 — Enforce email preferences before notification delivery

### PRIV-248 — Fail closed when recipient email preference is disabled or unknown

- **Before:** the notification dispatcher loaded a recipient address and sent queued email without checking `notification_preferences`. The recovered schema contains `email_enabled` and `urgent_email_enabled`, and the Portal displays these saved settings even though it cannot edit them yet.
- **Plan:** require the current recipient's preference row before any email-provider call; routine mail requires email enabled, urgent mail requires both email and urgent email enabled, and missing/malformed evidence must not send.
- **Result:** `VERIFIED` locally. Policy tests cover routine/urgent opt-in, opt-out, missing/malformed rows and recipient mismatch; a focused offline browser test confirms an opted-out recipient is not passed to provider delivery. All 281 unit tests and 132 offline browser tests pass; TypeScript and production build pass. No live email or DB mutation was performed. Preference editing and live provider delivery remain unverified.

## Phase 264 — Bound client organization scope resolution

### PERF-247 — Cap membership reads before building Portal filters

- **Before:** `getClientOrganizationIds` fetched every membership and active organization row without a limit. Several Portal loaders then embedded the resulting IDs in PostgREST ownership filters; only some callers checked for a scope above 100 after the unbounded read.
- **Plan:** read at most 101 membership rows, reject scopes above 100, validate every membership identifier and confirm active organization results belong to the membership set.
- **Result:** `VERIFIED` locally. Three policy tests cover de-duplication, inactive memberships, malformed/out-of-scope rows and the 100-ID cap; the focused Portal organization/support browser case passes, all 280 unit tests pass, TypeScript and full production build pass. This changes only query bounds and fail-closed handling; no membership rows or RLS policies changed.

## Phase 263 — Add a bounded loopback performance smoke baseline

### PERF-246 — Measure public production-build GET routes locally

- **Before:** there was no repeatable local tool to sample page response latency under bounded concurrency; staging and RLS-aware load evidence are still unavailable.
- **Plan:** add a GET-only benchmark restricted to loopback hosts, with capped request/concurrency inputs and a clear boundary between local smoke measurements and staging load acceptance.
- **Result:** `VERIFIED` locally. A production build served through the offline provider completed 80/80 requests across `/`, `/about`, `/services`, and `/portfolio` at concurrency 4 (25.19 requests/second; route p95 276–365 ms). No writes or external provider calls were made. This is not a production or database load test.

## Phase 262 — Record query evidence required before index work

### PERF-245 — Inventory observed query shapes without guessing production indexes

- **Before:** the application has bounded project, invoice, message, grant and notification queue queries, but the recovered API schema contains no index definitions or query plans.
- **Plan:** document the current filters/sorts and specify the schema, staging plan and load-test evidence needed before adding indexes or a separate load balancer.
- **Result:** `APPLIED` as a planning artifact in `docs/DATABASE_PERFORMANCE.md`. No SQL was authored or run. The table index inventory and RLS-aware plans remain outstanding.

## Phase 261 — Confirm notification provider acceptance before marking sent

### QUEUE-244 — Require a provider message ID and guard finalization

- **Before:** a successful Resend HTTP response could be marked `sent` even if its bounded JSON body was missing, malformed or did not contain a valid message ID. Several final status updates also did not compare against the row's claimed `processing` state or check whether the update succeeded.
- **Plan:** treat only a valid, bounded provider message ID as confirmed delivery; keep ambiguous outcomes out of automatic retry; guard all post-claim status changes on `processing` and report unsuccessful finalization.
- **Result:** `VERIFIED` locally. Resend response policy tests cover confirmed and ambiguous bodies; TypeScript passes. No live email was sent and no database rows were changed. Durable stale-job recovery and scheduled retries remain open.

## Phase 260 — Guard the Admin overview endpoint against signed-out access

### SEC-243 — Add a signed-out and cache-control regression

- **Before:** the overview route already checked `admin.view` and set private no-store headers, but browser coverage only exercised an authenticated dashboard load with delayed counts.
- **Plan:** verify an unauthenticated request receives no operational counts and a non-cacheable response.
- **Result:** `VERIFIED` locally. The focused offline browser regression receives HTTP 403, `{ error: "Forbidden." }`, and a `no-store` cache directive. Next adds its own `max-age=0` directive in this runtime; the test checks the essential no-store property. No live Supabase access was used.

## Phase 259 — Align the dashboard browser assertion with its heading

### QA-242 — Correct a stale Portal activity heading expectation

- **Before:** the full offline browser run passed 129 of 130 cases. The remaining dashboard/project case expected “Recent account updates,” while the current page heading is “Account updates.”
- **Plan:** update only the assertion to match the current visible heading and rerun the affected dashboard case.
- **Result:** `VERIFIED` locally. The focused dashboard/project browser case passes after the assertion update. The full browser suite was not rerun after this test-only correction; no application behavior changed.

## Phase 258 — Keep Admin overview counts off the shell request

### PERF-241 — Load dashboard counts through a private endpoint

- **Before:** the Admin dashboard awaited six parallel exact-count reads before returning its heading and workspace content. A slow count query therefore delayed the entire page response.
- **Plan:** keep the authenticated shell independent of the count reads, load counts through a private `admin.view`-authorized endpoint, validate its response in the client, and show an accessible loading state while it resolves.
- **Result:** `VERIFIED` locally. A focused offline browser test delays the endpoint and confirms the page heading and skeleton render first, then the six counts replace the skeleton. The endpoint preserves the existing parallel queries and authorization; no live data behavior changed.

## Phase 257 — Reverify the current integrated branch

### QA-240 — Run all unit tests and build after overview handling

- **Before:** the Admin overview count behavior changed after the last full branch verification.
- **Plan:** run the complete Node test suite and production build to confirm the updated loader and page remain compatible with the integrated app.
- **Result:** `VERIFIED` locally. `npm test` passes all 274 tests. `npm run build` compiles, completes TypeScript, and generates all 141 static pages. No live database or provider acceptance is implied.

## Phase 256 — Preserve unknown Admin overview counts

### DATA-239 — Distinguish failed counts from empty work queues

- **Before:** Admin overview count reads ran in parallel, but an error or null count was presented as zero, making unavailable data look like an empty queue.
- **Plan:** retain exact zero, map errors and malformed counts to an unavailable state, and keep the existing concurrent, authenticated queries.
- **Result:** `VERIFIED` locally. Focused count-policy tests and TypeScript pass. No database access behavior or query scope changed.

## Phase 255 — Recheck dependency advisories

### SEC-238 — Confirm installed dependency audit status

- **Before:** dependency security status was recorded in an earlier repository audit and could have changed since then.
- **Plan:** query the current lockfile dependency tree with npm audit at the low severity threshold; do not change packages unless the audit identifies a concrete issue.
- **Result:** `VERIFIED` locally. `npm audit --audit-level=low` reports zero vulnerabilities. No dependency or lockfile changes were needed.

## Phase 254 — Verify the cumulative server-hardening batch

### QA-237 — Run the complete unit suite and production build

- **Before:** recent request-boundary, provider-timeout, and settlement-adapter changes had focused checks, but the combined branch had not yet been verified end to end.
- **Plan:** run the complete Node unit suite and production Next.js build against the clean pushed branch; record any gaps without implying deployed-provider or database acceptance.
- **Result:** `VERIFIED` locally. `npm test` passes all 272 tests. `npm run build` compiles, completes TypeScript, and generates all 141 static pages. Authenticated staging, live Supabase/RLS, Paystack, Resend, and Turnstile acceptance were not exercised.

## Phase 253 — Cap generic Admin mutation request bodies

### SEC-236 — Bound disabled workflow and commercial mutation parsing

- **Before:** Admin workflow and commercial POST/PATCH routes parsed arbitrary-size JSON bodies before resolving their table permission and returning the existing unavailable response.
- **Plan:** apply a 1 KiB streaming JSON cap before parsing, preserve no-store validation errors, and require `table` to already be a string instead of coercing arbitrary JSON values. Leave all mutations unavailable.
- **Result:** `VERIFIED` locally. Bounded body tests cover the Admin-sized limit and cancellation; TypeScript and `git diff --check` pass. No workflow mutation or database write was performed.

## Phase 252 — Validate runtime settlement adapter outcomes

### PAY-235 — Fail closed on unknown atomic adapter responses

- **Before:** the settlement service typed the atomic store response as a closed union, but passed its runtime value directly into the result. An adapter returning an unexpected value could be surfaced as an unrecognized settlement kind.
- **Plan:** inspect the actual response against the five supported outcomes and map every other runtime value to `unavailable`, without changing the atomic adapter contract.
- **Result:** `VERIFIED` locally. Focused Paystack settlement service tests and TypeScript pass; an unknown adapter response now fails closed. No database adapter, payment or provider request was exercised.

## Phase 251 — Bound and time-limit Turnstile verification

### SEC-234 — Fail closed on untrusted Turnstile provider responses

- **Before:** public enquiry verification used `FormData`, had no timeout, parsed an unbounded JSON reply, and a network exception escaped to the route's generic invalid-request response.
- **Plan:** move verification to a reusable helper with injectable fetch, fixed Cloudflare endpoint, URL-encoded fields, an 8-second timeout, and a 16 KiB response limit. Return false for missing secret/token, non-success HTTP, malformed or oversized replies, and network/timeout errors.
- **Result:** `VERIFIED` locally. Focused Turnstile unit tests and TypeScript pass; no provider request or contact submission was made.

## Phase 250 — Bound Resend replies and handle uncertain provider outcomes

### REL-233 — Limit provider response size and finalize timed-out sends for review

- **Before:** the notification dispatcher called `response.json()` without a response-size bound or timeout. A network exception could leave a claimed delivery in `processing`; retrying an uncertain provider result automatically could send a duplicate.
- **Plan:** cap parsed Resend replies at 16 KiB, validate provider message IDs and error text, apply an 8-second timeout, and mark a transport-uncertain attempt as failed with an explicit manual-review message using a conditional update. Preserve current retry behavior for explicit non-2xx provider responses.
- **Result:** `VERIFIED` locally. Focused response and dispatch-policy tests pass; TypeScript and `git diff --check` pass. No provider call or database update was made. Durable stale-claim recovery, atomic delivery lifecycle, and provider idempotency remain open.

## Phase 249 — Bound internal notification dispatch requests

### SEC-232 — Strictly validate the privileged dispatch batch limit

- **Before:** the secret-protected notification dispatcher parsed an unbounded JSON body and coerced `limit` through `Number`, allowing malformed values to reach a privileged queue query.
- **Plan:** cap the JSON body at 1 KiB, accept an omitted limit as the existing default of 25, and accept an explicit limit only as a safe integer from 1 through 100. Reject malformed payloads before creating a service client or querying the queue.
- **Result:** `VERIFIED` locally. Focused dispatch parser and bounded request-body tests pass, and TypeScript passes. This does not verify a live scheduled invocation or change notification delivery/retry behavior.

## Phase 248 — Reject invalid or over-limit enquiry fields

### SEC-231 — Validate recognized public enquiry fields without silent truncation

- **Before:** the contact route bounded the request body and trimmed recognized fields, but silently truncated overlong strings and converted wrong-typed values to empty strings. That could alter a submission without telling the sender.
- **Plan:** extract a pure parser for recognized fields, preserve explicit per-field limits, reject overlong or non-string values with a safe client error, and test valid optional fields and boundary failures.
- **Result:** `VERIFIED` locally. Focused contact/request-body unit tests (8) and `npx tsc --noEmit` pass. The route still uses the existing Turnstile, rate limit and persistence paths; no live submission or database write was performed.

## Phase 247 — Protect the Supabase service-role client module

### SEC-230 — Prevent browser imports of the privileged Supabase client

- **Before:** `lib/supabase/service.ts` reads `SUPABASE_SERVICE_ROLE_KEY` and creates a privileged client but lacked Next.js's explicit `server-only` marker. Its current call sites are server routes, yet an accidental future Client Component import had no build-time boundary.
- **Plan:** mark the module server-only, preserve its existing key lookup and client settings, and verify the current server consumers still compile.
- **Result:** `VERIFIED`. The module's imports are limited to `app/api/contact/route.ts` and `app/api/internal/notifications/dispatch/route.ts`. TypeScript and the production build pass. No key value, database grant, or business data changed.

## Phase 246 — Distinguish the provider client from checkout readiness

### FIN-229 — Report the Paystack route as disconnected

- **Before:** the Admin integration checklist described the first step only as “Not implemented” and did not mention that a server-only initialize/verify client now exists without a route.
- **Plan:** label the checkout route as disconnected, state that the low-level client has offline mock coverage, and retain the overall disabled state until ownership checks, attempts, signed webhook handling and atomic settlement are connected.
- **Result:** `VERIFIED`. The production build passes and generates all 141 static pages. The focused Admin payment-register browser test passes and confirms no write request. TypeScript is included in the production build and passes. Provider credentials and live Paystack are not used.

## Phase 245 — Mark provider credentials and requests as server-only

### SEC-228 — Prevent browser imports of the Paystack client

- **Before:** the new provider client accepted its secret only as a function argument, but Next.js had no explicit module boundary preventing a future Client Component from importing it.
- **Plan:** add Next.js's `server-only` marker to the client, declare the marker package, and run Node unit tests with the React server condition so the marker resolves safely in tests.
- **Result:** `VERIFIED`. The full Node unit suite passes (257 tests), TypeScript passes and `npm run build` compiles successfully with all 141 static pages generated. The marker package is now a production dependency, and the client cannot be imported from a Client Component during Next.js bundling. No provider request or credential use occurred.

## Phase 244 — Add a bounded Paystack server client

### PAY-227 — Validate checkout initialization and transaction verification

- **Before:** payment amount and settlement orchestration policies existed, but there was no reusable server-side Paystack HTTP client for initializing or verifying a transaction.
- **Plan:** add fixed-origin Paystack requests with a bounded timeout and redirect rejection; validate server-owned initialization facts and exact application-origin callback URLs; accept only matching references and the official HTTPS checkout host; normalize verification facts without treating them as settlement.
- **Result:** `VERIFIED` locally. Mock-fetch tests pass for request shape, invalid input, unsafe/mismatched checkout responses, exact transaction verification and provider/network errors. The combined payment, provider and webhook-focused suite passes (20 tests); `npx tsc --noEmit` and `git diff --check` pass. No real Paystack request or credential was used, no application route invokes this client, and it does not persist attempts or settle invoices.

## Phase 243 — Add a trusted-attempt settlement orchestration boundary

### PAY-226 — Match verified charges before the atomic store contract

- **Before:** the signature and exact amount-match policies were standalone. No application service required a trusted payment attempt before a verified charge could request settlement.
- **Plan:** add an orchestration service that accepts only normalized verified charge facts, validates their runtime shape, looks up a server-trusted Paystack attempt by reference, compares exact reference/amount/currency, and delegates a matching charge to an explicitly atomic repository operation. Keep it unmounted until a verified transaction-backed store exists.
- **Result:** `VERIFIED` locally. Focused payment amount, webhook and settlement-service tests pass (15 tests); `npx tsc --noEmit` and `git diff --check` pass. The fake adapter tests confirm malformed charge facts, missing/changed attempts and adapter failures do not become successful settlements. Signature verification remains an upstream HMAC-policy precondition. No route, Supabase write, provider call or live settlement was added.

## Phase 242 — Convert invoice amounts exactly for provider requests

### PAY-225 — Add a safe decimal-to-minor-unit policy

- **Before:** the checkout path has no exact policy for converting decimal invoice values into the integer minor units expected by Paystack. Floating-point conversion could round a charge amount or conceal excess invoice precision.
- **Plan:** accept only canonical decimal strings, an uppercase currency code and an explicit configured fraction scale; use integer arithmetic, reject non-zero precision beyond the currency scale and reject values outside JavaScript's safe integer range. Keep invoice lookup, provider initialization and settlement disconnected while SQL/provider work remains deferred.
- **Result:** `VERIFIED` locally. Focused payment amount and Paystack webhook policy tests pass (10 tests); `npx tsc --noEmit` and `git diff --check` pass. This policy does not select currency rules, read or mutate invoices, initialize a provider transaction, or establish payment settlement. No SQL or live provider calls were made.

## Phase 241 — Preserve concept preview contrast across themes

### DESIGN-224 — Keep static device screens in their intended light palette

- **Before:** the global dark-theme surface rule also changed the mock laptop, tablet and phone screen backgrounds, leaving their fixed dark concept text with poor contrast.
- **Plan:** keep illustrative device screens on an explicit white surface and correct translucent hero labels while allowing the surrounding public page to follow light, dark or system appearance.
- **Result:** `VERIFIED`. Production screenshots confirmed the static screens and hero labels retain readable contrast in light, dark and system-following-dark modes; the site chrome switches themes as expected. `npm run typecheck`, `npm run build` and `git diff --check` pass.

## Phase 240 — Refine the Client Portal dashboard

### DESIGN-223 — Clarify dashboard hierarchy and responsive navigation

- **Before:** the Portal dashboard presented quick links as plain text cards, while the compact header hid its identity on the narrowest screens.
- **Plan:** organize the existing destinations, recent projects and notifications into a responsive overview; make the compact header useful on small screens; tune the welcome surface for light and dark themes. Preserve existing data sources, access rules and destinations.
- **Result:** `VERIFIED`. `npm run typecheck`, `npm run build` and `git diff --check` pass; all 141 static pages generated. Live database authorization and external payment/referral integrations were not changed.

## Phase 238 — Show the existing portfolio concept across devices

### DESIGN-221 — Replace the abstract homepage preview with static device artwork

- **Before:** the homepage's CarePath concept tile used generic gray placeholder blocks, so visitors could not inspect its visual direction on laptop, tablet and phone sizes.
- **Plan:** add a responsive, non-interactive device composition using the existing CarePath concept, keep it labelled as concept work and link it to its current portfolio detail. Do not select new sample industries before research.
- **Result:** `VERIFIED`. A static laptop, landscape tablet and phone composition replaces the abstract placeholder in the homepage feature. `npm run typecheck` and `npm run build` pass; all 141 static routes generate successfully. No new industry sample or client claim was added.

## Phase 239 — Redesign the homepage first impression

### DESIGN-222 — Give the static concept preview a responsive hero layout

- **Before:** the homepage hero was centered with a fixed large heading, a legacy compass-star glyph and a separate concept card much farther down the page.
- **Plan:** make the responsive CarePath concept preview prominent beside the public value proposition, use the approved brand direction, keep concept status explicit and maintain clear project and portfolio routes. Use theme-aware action contrast.
- **Result:** `VERIFIED`. The hero is now a split editorial layout on wide screens and a stacked layout on small screens; the old star and duplicate lower concept card were removed. `npm run typecheck` and `npm run build` pass; all 141 static routes generate successfully.

## Phase 237 — Extend the brand system across themes and loading states

### BRAND-220 — Apply the Meridian identity on all application surfaces

- **Before:** the approved logo was only used in public header/footer and Portal; sign-in and Admin still had old text or M treatments. The favicon was light-only, loading boundaries used generic gray pulses, and 404 content reused one public return path for all workspaces.
- **Plan:** centralize responsive light/dark brand lockups; apply the mark to Admin and sign-in; add light/dark browser and Apple icons, an updated share preview, theme-aware branded skeleton loaders, and contextual 404 actions for public, Portal and Admin.
- **Result:** `VERIFIED`. Shared responsive brand lockups, theme-specific favicon and Apple icon, social preview, reduced-motion-aware skeletons and workspace-specific 404 links are in place. `npm run typecheck` and `npm run build` pass; Next.js generated all 141 static routes.

## Phase 236 — Apply the approved Meridian identity

### BRAND-219 — Replace temporary marks with the approved M logo

- **Before:** the public header and footer used a gradient app tile and serif wordmark; the Portal used a separate outlined M. The approved visual concept is a bold navy M, a cobalt triangular accent, a sans-serif Meridian wordmark and spaced Solutions label.
- **Plan:** create the approved mark as responsive vector artwork, use the same lockup across public and Portal surfaces with contrast-aware color, and add a matching browser icon. Do not add logo exploration boards to the repository.
- **Result:** `VERIFIED`. Shared public and Portal logo components and the SVG browser icon are in place. `npm run typecheck` and `npm run build` pass; the optimized build generated all 140 static pages. No draft image board is tracked.

## Phase 235 — Wait for streamed Admin communications rows

### TEST-218 — Count conversation and channel records after streaming

- **Before:** GitHub run 52513705052 failed when the internal conversation browser test counted its links immediately after navigation and observed zero before streamed records arrived. The same test also counted message articles and channel links without first waiting for records.
- **Plan:** wait for the first conversation link, message article and channel link before asserting each existing bounded count. Preserve membership, scope, projection, pagination and privacy assertions.
- **Result:** `APPLIED`. Focused browser regression and full workflow rerun are pending. No app behavior or authorization policy changed.

## Phase 234 — Reuse Admin authorization across paired permissions

### PERF-217 — Avoid duplicate Admin session/profile reads

- **Before:** nine Admin views checked read/view and manage permission by calling the single-permission helper twice. Services, FAQs, Blog, Testimonials, Team, Portfolio and Meetings performed both calls concurrently; Refund detail performed its second call with the refund read, and Reconciliation repeated the authorization serially. Each call created a Supabase client and re-read session/profile.
- **Plan:** pass each existing pair to `requireAdminAccessMany`, retain the separate read/view and manage decisions, and keep data reads behind the same view/access checks.
- **Result:** `VERIFIED` locally. Typecheck and the optimized production build pass. Two focused browser runs pass (9 and 5 tests; some finance/meeting cases overlap), covering the content registers, meeting list, refunds and reconciliation. The full GitHub workflow for this change is pending. Existing role/grant policy and per-key decisions are unchanged; no data writes occurred.

## Phase 233 — Parallelize Portal project detail reads

### PERF-216 — Run independent project reads concurrently

- **Before:** after the project account/scope check, the detail loader waited for milestones and dependent tasks, then fetched client-visible updates and change requests serially. These last two reads do not depend on the task result, so the page paid for avoidable round trips.
- **Plan:** start the bounded milestone, client-visible update, and change-request queries together after project authorization. Keep task loading dependent on the verified milestone IDs and preserve the independent safe projections and error states.
- **Result:** `VERIFIED`. The focused Portal project-detail browser regression and TypeScript check pass locally; full GitHub workflow 52509908185 passes browser, foundation and database jobs. The optimized production build passed immediately before this read-scheduling change. No SQL, data policy, scope, or write behavior changed. Staging latency still needs measurement.

## Phase 232 — Assert intent prefetch without assuming request count

### TEST-217 — Allow framework-level duplicate RSC requests after one hover

- **Before:** GitHub browser run 52505803409 failed because one hover produced two RSC requests for `/portal/projects`, while the test required exactly one. The no-request-before-hover check passed; the failure was the exact request count.
- **Plan:** assert that the target route is prefetched after hover without assuming Next.js emits exactly one RSC request. Keep the pre-hover zero-request assertion.
- **Result:** `VERIFIED` locally. The focused Playwright check passes with zero target requests before hover and target requests after hover. Full GitHub workflow passed in run 52507799959. Staging latency and prefetch request counts still need production-like measurement.

## Phase 231 — Wait for Portal document and project rows

### TEST-216 — Avoid counting list rows before streamed data arrives

- **Before:** a full browser rerun found two list assertions that immediately counted Shared Documents and Portal project rows after navigation. The streamed pages sometimes reached the loading shell before their records, producing a transient zero; focused local checks confirm the records appear afterward.
- **Plan:** wait for the first record link in each list before asserting the existing page-size and pagination behavior.
- **Result:** `VERIFIED`. Focused Shared Documents and Portal project dashboard/list checks pass (2/2). No application behavior changed. Full GitHub workflow 52507799959 passes browser, foundation and database jobs.

## Phase 230 — Prefetch large workspace menus on intent

### PERF-215 — Avoid warming every visible sidebar route

- **Before:** the Admin and Portal sidebars contain dozens of workspace links. Default Next.js link behavior can prefetch route shells as those links enter the viewport, even when the user does not open those workspaces. That adds background requests to authenticated navigation.
- **Plan:** render sidebar links with viewport prefetch disabled, and use a shared accessible link that prefetches on pointer entry or keyboard focus. Preserve native link behavior and check that a target is not prefetched before intent but is warmed on hover.
- **Result:** `VERIFIED`. TypeScript, the optimized production build, all 245 unit tests, the focused pointer-intent browser check, and full GitHub workflow 52507799959 pass. The browser check confirms zero `/portal/projects` prefetches before intent and a target prefetch after hover; it does not assume a fixed RSC request count. Staging latency and prefetch request counts still need production-like measurement.

## Phase 229 — Wait for streamed records in browser checks

### TEST-214 — Assert paginated content after it streams into loading states

- **Before:** the full GitHub browser run found that the notification list, People directory and HR employee register occasionally had zero links immediately after `page.goto()`. These routes now stream their loading shell before the records; the test counted before the page data resolved. The records appeared when the same checks were run after waiting for the first link.
- **Plan:** wait for the first row link before checking page counts on each affected list. Keep the expected bounded count and subsequent pagination/detail assertions unchanged.
- **Result:** `VERIFIED`. Focused notification and People/HR browser checks pass (2/2), and the full GitHub run 52503150069 passes browser, foundation and database jobs. No application access logic or production behavior changed.

## Phase 228 — Batch multi-permission Admin access checks

### PERF-212 — Reuse authorization evidence across Admin workspace permissions

- **Before:** commercial and project/activation workspaces each called `requireAdminAccess` separately for view and manage. Each call created a Supabase client, validated the same user, loaded the same profile and queried the permission/grant pair. The Admin overview also repeated all of that after its own authorization check.
- **Plan:** load one session and profile for a permission set, fetch matching role permissions and global grants once each in parallel, and evaluate every requested permission using the existing fail-closed policy. Reuse the authorized client for the overview counts. Keep single-permission callers and scope checks unchanged.
- **Result:** `VERIFIED` locally. TypeScript, the optimized production build and all 245 unit tests pass. Focused browser checks pass for Admin client denial, commercial and project workspace pages, refund scope, legal access, Portal booking pagination and HR pagination. No live SQL or provider operations ran.

### TEST-213 — Match streamed access and not-found assertions to Next.js responses

- **Before:** adding route loading boundaries lets Next.js stream the shell before page authorization or existence checks finish. In that case, a server redirect/not-found is correctly encoded as `NEXT_REDIRECT` or `NEXT_HTTP_ERROR_FALLBACK;404` in the streamed body, while the HTTP response remains 200. Existing browser checks treated every response as a pre-stream 307 or 404. The People fixture also had 29 rows while its second-page assertion expected 28 total.
- **Plan:** accept either the traditional HTTP status/Location or the documented streamed marker, and update the People second-page fixture count. Keep access-denial assertions, and explicitly check the client is still rejected by the Admin proposal API.
- **Result:** `VERIFIED` in focused browser checks. Signed-out Admin routes, client-only Admin denials, the legal review denial, refund not-found, and People pagination pass. The separate booking list regression also passes when its browser file runs in isolation. This aligns test expectations with streaming without changing access decisions.

## Phase 227 — Keep Admin authorization checks request-local

### PERF-211 — Remove cached Admin identity and permission decisions

- **Before:** the navigation optimization wrapped the Admin session and permission checks with React `cache`. Although intended to avoid duplicate reads during a render, the subsequent GitHub and local full browser runs reported signed-out Admin requests returning `200` where they expected redirects. The behavior is not safe to leave as a caching optimization without a green security regression suite.
- **Plan:** remove the cache and restore direct session reads in the Admin layout and permission helper. Keep the loading boundaries, deferred Portal unread count and batched project workspace reads. Re-run browser coverage and record unresolved failures without labeling this change verified.
- **Result:** the cache was removed. Phase 228 confirmed the reported browser failures were response-shape and fixture expectations: streamed redirects/not-found results return HTTP 200 with Next.js control markers, and People page two contains four rows. No access decision was broadened. No database or provider writes ran.

## Phase 226 — Batch Admin project workspace reads

### PERF-210 — Reduce serial project roster lookups

- **Before:** the delivery tab loaded milestones/tasks, task assignee names, the active project roster and roster names in four serial stages. The Team tab loaded members, display names, HR permission and approved leave in four serial stages after project authorization.
- **Plan:** keep the project authorization check first, then load independent delivery/team prerequisites in parallel and resolve the displayed task/member profile names with one bounded query. Preserve profile-ID omission, HR gating, leave evidence semantics and existing unavailable states.
- **Result:** `VERIFIED` locally. TypeScript and the optimized production build pass, all 245 unit tests pass, and the three focused project browser regressions confirm project tabs, unresolved assignee-ID hiding and PM cover behavior. Delivery now uses one bounded profile-name request for visible task assignees and active project members; Team member names and approved leave load in parallel after their access checks. No SQL or live database operation ran.

## Phase 225 — Keep slow navigation work off the first render

### PERF-209 — Stream loading states and defer the Portal badge count

- **Before:** there were no route loading boundaries, Admin layout and page could independently verify the same identity, and the Client Portal awaited an exact unread-notification count before returning every page.
- **Plan:** add root/Admin/Portal loading feedback; move the Portal count behind a private, no-store endpoint requested after the shell mounts. Preserve notification counts and permission checks. Delay the count in an isolated browser fixture and verify the Portal destination is available while that request remains pending.
- **Result:** `VERIFIED` in the full GitHub workflow and focused local checks. The delayed badge test confirms the page heading is available while the count request remains pending, then the badge appears when the count resolves. The count is refreshed after each Portal route change, remains scoped to the signed-in profile and is not cached. Admin caching was removed and tracked in Phase 227. No SQL or provider operation ran; actual production latency still needs a staged measurement.

## Phase 224 — Hide unneeded referrer identity from finance-only review

### PRIV-208 — Omit referrer profile IDs until identity access is verified

- **Before:** the `finance.view` referral commission register selected and rendered `referrer_id` even though commission eligibility, attribution and payout flows are not verified and finance-to-client identity access has not been reconciled.
- **Plan:** remove the profile ID from the query, safe projection and UI; retain record status/dates and exact permission checks. Verify that the offline fixture's referrer ID is absent from the rendered finance page and no writes occur.
- **Result:** `VERIFIED` locally. All 245 unit tests and TypeScript pass; the optimized production build succeeds, and the focused referral browser case confirms the referrer profile ID and exact amount are absent, pagination and the finance gate remain intact, and no writes occur. Referral attribution and payout remain unavailable.

## Phase 223 — Restore newest-first fix-log ordering

### DOC-207 — Keep phase history in descending order

- **Before:** the fix log declares newest-first ordering, but recent inserted phases and several older groups were out of numeric order.
- **Plan:** sort phase sections by descending phase number without changing the contents of their entries, then verify the full sequence is monotonic.
- **Result:** `VERIFIED` by heading-order check. All existing phase bodies and evidence were preserved.

## Phase 222 — Align GitHub Actions with the Node 24 runner

### CI-206 — Upgrade checkout and Node setup actions

- **Before:** GitHub Actions completed the foundation and database jobs but annotated that `actions/checkout@v4` and `actions/setup-node@v4` target Node 20 while the runner forces Node 24.
- **Plan:** move all workflow uses to v5, then verify with the existing foundation, database and browser jobs. Do not change application runtime or dependency versions.
- **Result:** `APPLIED`, awaiting GitHub Actions confirmation on the pushed commit.

## Phase 221 — Connect permission catalog to request preparation

### GOV-205 — Prefill a request from the registered permission definition

- **Before:** internal users could inspect a registered permission key and prepare an access request, but had to copy and re-enter the key manually. The catalog did not connect to the request workflow.
- **Plan:** add a permission-detail link that passes only the catalog key to the request-preparation page, validate it against the existing key format, prefill the form, and verify the flow stays local with no submit or grant operation.
- **Result:** `VERIFIED` locally. TypeScript and the optimized production build pass; the focused catalog-detail browser case confirms the registered key is prefilled, the destination remains local preparation, and no request/grant write occurs. Permission requests remain unsent and self-approved elevation remains prohibited.

## Phase 220 — Give both incident owners distinct accessible help

### ACCESS-204 — Associate each incident owner with its own guidance

- **Before:** the incident form used one `id` for both the lead and communications-owner descriptions. Both fields pointed at it, leaving a duplicate document ID and ambiguous screen-reader descriptions.
- **Plan:** give each field a unique, relevant `aria-describedby` target and verify each target resolves exactly once in the browser. Preserve the separate-owner and no-write safeguards.
- **Result:** `VERIFIED` locally. TypeScript and the optimized production build pass; the focused incident browser case confirms both owner fields reference a unique help element, still requires distinct role/team owners, and sends no writes. Incident recording and notification remain unavailable.

## Phase 219 — Link delivery review to project evidence

### BUILD-203 — Give approval preparation direct access to client-visible records

- **Before:** client delivery approval preparation asked clients to confirm scope, deliverables, handoff and open issues, while the project detail page showed those records separately. The review form did not provide direct links, and its wording described the checklist gap without helping the client inspect the available evidence.
- **Plan:** add stable project-detail anchors and direct links from approval preparation to client-visible milestones/tasks, updates, change-request history and documents. Keep all review actions local and unsent; verify link targets, anchor presence and absence of writes.
- **Result:** `VERIFIED` locally. All 245 unit tests pass, TypeScript and the optimized production build pass, and the complete 127-case offline browser suite passes. The delivery-review case confirms all four links resolve to the intended project anchors/documents, sends no writes, and leaves completion unchanged. No database or provider operation ran.

## Phase 218 — Require access boundary review before decision preparation

### GOV-202 — Confirm requested permission scope and duration

- **Before:** assigned non-requester approvers could prepare a reasoned approve/decline recommendation after seeing the request, but the local review did not require explicit acknowledgement of the exact scope or requested date window. These checks must remain separate from granting effective access.
- **Plan:** require separate scope and duration review acknowledgements in the local decision preparation policy and form, show both in the review summary, and keep recording disabled. Cover missing acknowledgement, assigned non-self review and zero writes.
- **Result:** `VERIFIED` locally. All 245 unit tests pass, TypeScript and the optimized production build pass, and the focused assigned-approver browser case confirms both scope/window acknowledgements are required before local review. The same case confirms self-review is blocked and no write is sent. Decision recording, grant issuance and audit mutation remain disconnected.

## Phase 217 — Make browser evidence portable to GitHub Actions

### BUILD-201 — Keep screenshot and interaction checks independent of runner paths

- **Before:** the full GitHub browser job failed because 13 screenshot checks wrote to hard-coded `/workspace/scratch`, which does not exist on GitHub-hosted runners. Other auth/file mocks also failed because the workflow built the client with the invalid `offline-public-key` placeholder, so Supabase rejected the key before making any request. Slow-runner waits also had only 8–12 second defaults.
- **Plan:** write screenshots to a created, ignored repository-local `.test-artifacts` directory, use a syntactically valid throwaway anon-shaped key and a CSP-permitted test URL while keeping provider requests intercepted, and raise default browser interaction timeouts to 20 seconds. Run targeted auth/file tests and the full browser suite.
- **Result:** `VERIFIED`. The production build and full browser suite pass 127/127 locally with the CSP-permitted `https://offline-test.supabase.co` origin. Focused coverage includes 10/10 auth cases and both private-file gateway cases. A diagnostic run confirmed the prior `.invalid` host was blocked by the app's `connect-src` policy before Playwright could intercept it. The GitHub PR run also passed foundation, database and browser jobs. Requests remain mocked; no application behavior or live provider/database state changed.

## Phase 216 — Constrain consultation dates to the selected time zone

### BUILD-200 — Hide dates before today in the requester's local zone

- **Before:** the consultation preview rejected past dates using the selected IANA time zone, but the date picker allowed users to select them before seeing a validation error.
- **Plan:** share a time-zone-local today calculation between the browser date minimum and the existing submission validator. Test east/west-of-UTC rollover and invalid zones, and preserve the no-booking/no-send boundary.
- **Result:** `VERIFIED` locally. Five account policy tests cover zone-local day rollover and invalid zones; the public consultation browser check confirms the date picker minimum is present, the request remains a review-only draft and no writes occur. TypeScript and the production build pass. No availability check, booking or notification occurred.

## Phase 215 — Reconcile stale communications API documentation

### DOCS-199 — Match the performance backlog to the closed route

- **Before:** the continuous performance section said `/api/communications` still ran broad `select("*")` reads and needed its direct-access contract reviewed before removal, while the current route returns private/no-store `410` before message operations and has no application callers.
- **Plan:** replace that stale claim with the current verified route state and retain the actual remaining communication and pagination work.
- **Result:** `VERIFIED` by source comparison and the existing focused route-gating browser test. No application behavior, database or provider state changed.

## Phase 214 — Prefill referral program support drafts

### BUILD-196 — Keep referral questions tied to the correct workflow

- **Before:** the Client Portal clearly stated that referral sharing is inactive, but its support link opened a blank request with no referral context.
- **Plan:** prefill a “Referral program question” subject while keeping the draft unsent and the program inactive. Verify the support preparation field and existing account-scoped referral list/detail behavior; do not create referral attribution, commissions or payouts.
- **Result:** `VERIFIED` locally. The focused referral browser test confirms the support path opens with “Referral program question” prefilled, and existing pagination/account-scoped record behavior remains intact. TypeScript and the production build pass. No referral link, attribution, commission, payout, database or provider operation occurred.

## Phase 213 — Give clients a billing recovery path

### BUILD-195 — Prepare a support question when checkout is unavailable

- **Before:** invoice payment review correctly kept Paystack checkout disabled, but a client needing help to arrange payment had to leave the billing screen and find support.
- **Plan:** add a direct link to the local support-request preparation page and prefill a payment subject. Verify the subject and that checkout/payment mutation requests remain absent; do not send the request or contact Paystack.
- **Result:** `VERIFIED` locally. The focused invoice browser test confirms the support path opens with “Payment question” prefilled, checkout remains disabled, and no payment initialization or settlement request is sent. TypeScript and the production build pass. The support draft is still unsent; no provider or database operation ran.

## Phase 212 — Add public AI assistance entry and search metadata

### BUILD-194 — Give public visitors safe information and contact paths

- **Before:** the Architecture Master Plan includes public AI assistance, but the public website had no assistant route or discoverable entry. Only the protected Client Portal showed that AI was unavailable.
- **Plan:** add a canonical public route and desktop/mobile navigation entry that states no model request is made, provides FAQ/services/contact links, and appears in the sitemap. Cover metadata, route content and zero external/mutation requests.
- **Result:** `VERIFIED` locally. All five SEO metadata tests, the focused public-assistant browser test, TypeScript and the optimized production build pass. The browser check confirms public navigation, FAQ/contact links, canonical URL, sitemap inclusion and no mutations or external requests. No provider or database operation is introduced; public AI inference, approved knowledge and escalation remain unfinished.

## Phase 211 — Reconcile full browser regression expectations

### BUILD-193 — Match auth, disabled writes and bounded-page assertions to current contracts

- **Before:** the 126-case offline browser suite had 122 passes and four failures: an unauthenticated malformed POST expected body validation before auth (400 vs 401), the intentionally disabled Admin proposal write expected 400 instead of 410, the current second Client project page had one more fixture row than asserted, and one Admin project navigation timed out under the full-suite load.
- **Plan:** align only the status/count assertions with verified route/page behavior, raise that one slow navigation timeout, and rerun the affected cases together. Do not change production route behavior to satisfy stale test expectations.
- **Result:** `VERIFIED` locally. The four previously failing browser cases all pass on focused rerun. The 401-before-body-parse auth contract and 410 disabled-write contract are preserved; bounded project-page counts match the current offline fixture, and the slow Admin route test passes with its explicit timeout. The full run’s other 122 cases passed. No application behavior changed.

## Phase 210 — Add a Client Portal AI assistance workspace

### BUILD-192 — Keep AI unavailable while providing a clear human path

- **Before:** AI work existed only in Admin preparation. Clients had no Portal workspace describing AI status or connecting AI questions to the existing support preparation flow.
- **Plan:** add a protected Portal Assistant route with an explicit unavailable state, no context/model access and a human-support link that safely pre-fills an editable subject. Add responsive navigation and offline browser coverage for the route and zero-write handoff.
- **Result:** `VERIFIED` locally. The focused Portal browser check confirms assistant navigation, unavailable-state wording, the editable AI assistance support subject, disabled submission and zero mutation requests. TypeScript and the production build pass. No provider or database action ran.

## Phase 209 — Preserve an AI usage-policy review copy

### BUILD-191 — Export proposed usage controls without applying them

- **Before:** Admin could review proposed token limits, balance thresholds and evidence age, but leaving the page discarded the values and made offline owner review harder.
- **Plan:** add a local Markdown export with exact proposed values and explicit unapproved/unverified wording; test the unit artifact and browser download, preserving disabled save and zero provider/database calls.
- **Result:** `VERIFIED` locally. All 15 AI policy tests pass; the focused Admin browser case confirms the named Markdown download, proposed threshold values, unapproved/unapplied wording and zero mutation requests. TypeScript and production build pass. No provider or database operation ran.

## Phase 208 — Align incident owner inputs with the privacy notice

### BUILD-190 — Collect incident roles without personal names

- **Before:** the incident draft told users not to enter staff names, but then requested a proposed incident lead and communications owner without indicating that roles or teams were expected.
- **Plan:** relabel both assignments as role/team fields, provide examples and a clear privacy hint, retain the separate-owner check, and assert the inputs and preparation-only state in the browser test.
- **Result:** `VERIFIED` locally. The focused incident browser test passes with distinct role/team labels, same-owner rejection and preparation-only state; TypeScript and the production build pass. No incident record or notification is created.

## Phase 207 — Preserve an Admin refund recommendation review copy

### BUILD-189 — Export exact local recommendation context without processing

- **Before:** Finance managers could review a reasoned recommendation for a pending refund only in page memory. Leaving or refreshing the page lost the recommendation and its payment/amount context.
- **Plan:** allow an authorized preparer to download a clearly local-only Markdown copy containing the exact displayed record context, recommendation, rationale and checks required before any later refund. Keep decision recording and provider processing unavailable; verify content and no-write behavior.
- **Result:** `VERIFIED` locally. Both refund review-copy policy tests pass; the focused Admin refund browser check confirms the named Markdown download, exact record/payment/amount context, draft-only warning and zero writes. TypeScript and the production build pass. No database or provider operation ran.

## Phase 206 — Show webhook helper and route status separately

### BUILD-188 — Explain that the tested body cap is not wired to a route

- **Before:** Admin's Paystack readiness note named local HMAC/payment-match coverage but did not mention the new streaming body cap or clarify that no route uses these helpers.
- **Plan:** state the tested helper coverage and the absent webhook route separately, then assert that wording in the existing offline payment browser check. Keep payment initialization and settlement unavailable.
- **Result:** `VERIFIED` locally. The focused Admin payment browser case passes against the rebuilt app, TypeScript passes, and the production build succeeds. The UI keeps the webhook gate unavailable and explains that the tested helper is not mounted. No provider or database operation ran.

## Phase 205 — Bound Paystack request streaming before webhook verification

### BUILD-187 — Read webhook bodies under a strict byte cap

- **Before:** the pure signature verifier rejected payload strings above 64 KiB, but a future route could buffer an unbounded incoming request before calling it.
- **Plan:** add a streaming reader that stops once the byte cap is exceeded, preserves exact UTF-8 content for the existing HMAC check, rejects invalid UTF-8 and reports unreadable streams. Add offline tests for the cap, cancellation, Unicode and a leading BOM. Keep webhook routing, persistence, settlement and provider operations disabled.
- **Result:** `VERIFIED` locally. All eight Paystack webhook policy tests pass, including oversized-stream cancellation, exact-cap acceptance, multibyte overflow, invalid UTF-8 and signature-byte preservation. TypeScript and the production build pass. No webhook, database or provider action ran; a route and durable settlement remain unimplemented.

## Phase 204 — Keep unapproved legal notices out of search indexes

### BUILD-186 — Noindex Terms/Privacy drafts and omit sitemap entries

- **Before:** the public Terms and Privacy routes clearly stated they were unapproved, but inherited indexable metadata and were included in the public sitemap.
- **Plan:** retain direct access and canonical URLs, set `noindex,follow`, and remove only the unapproved legal notices from the sitemap. Add metadata and browser checks; restore indexing only when approved publication exists.
- **Result:** `VERIFIED` locally. Four SEO metadata tests pass, including the noindex canonical check; both focused public legal/sitemap browser tests pass; TypeScript and the production build pass. Legal pages remain directly reachable, and no legal approval or publication is claimed.

## Phase 203 — Disable unused generic Admin business APIs

### BUILD-185 — Block direct generic Admin reads and writes without workflow contracts

- **Before:** repository search found no UI callers for `/api/admin/projects`, `/api/admin/support`, `/api/admin/commercial`, `/api/admin/resources/[resource]` or `/api/admin/workflows`, while these routes could still read broadly or mutate project, support, commercial, content and operational records through generic paths. Live ownership/RLS and transaction/audit evidence is absent under the approved structure-first sequence.
- **Plan:** return permission-aware private/no-store `410` before database operations from these unused generic routes. Keep current scoped server loaders and local preparation screens. Add offline browser checks for authorized `410`, denied-client `403`, no-store headers and existing workflow-specific API guards.
- **Result:** `VERIFIED` locally. TypeScript and production build pass; focused offline browser coverage confirms authorized generic-route requests return no-store `410`, clients receive `403`, and finance guards retain their behavior. Repository search found no app callers. The blueprint coverage matrix now distinguishes guarded APIs from scoped screen reads and records the seven finance gates and current legal/refund preparation. No database query or mutation occurred through these endpoints; no SQL or provider operation ran.

## Phase 202 — Preserve reviewed refund request context locally

### BUILD-184 — Download a non-submitting refund review copy

- **Before:** a validated client refund request could be reviewed on screen, but the preparation was page-memory-only and could not be retained for the account holder's records.
- **Plan:** add an explicit user-triggered Markdown copy with invoice/payment identifiers, exact recorded/request amounts, currency, reason and an explicit notice that it is not submitted, approved, processed or proof of returned funds. Verify exact content in policy and browser tests; do not transmit the draft or enable submission.
- **Result:** `VERIFIED` locally. Four refund preparation policy tests, TypeScript and production build pass; the focused Portal browser test reads the Markdown copy and verifies the invoice/payment context, exact amount, non-submission warning and no mutation requests. Refund submission remains disabled. No database or provider operation ran.

## Phase 201 — Export counsel checklist preparation

### BUILD-183 — Download a local Terms and Privacy review checklist

- **Before:** the Terms/Privacy counsel checklist could be reviewed on screen only; its labels and status disappeared when leaving the page, and a downloaded checklist would omit the supplied indemnification wording shown for review.
- **Plan:** provide a local Markdown copy with checklist states, the exact supplied indemnification draft and its source label. Clearly mark it as internal preparation, not legal advice, approval, publication, consent or accuracy evidence. Test content and browser download; keep approval/publication unavailable and make no request.
- **Result:** `VERIFIED` locally. Three legal policy tests, TypeScript and production build pass; the focused browser test reads the downloaded file and confirms the supplied clause, source label and non-approval notice, while approval/publication remain disabled and no writes occur. No database or legal/provider operation ran.

## Phase 200 — Export an unapproved referral review copy

### BUILD-182 — Keep reviewed referral terms usable outside the page

- **Before:** the complete referral terms proposal existed only in browser memory and disappeared when leaving or reloading the page, limiting counsel/business review while persistence remains deferred.
- **Plan:** add a user-triggered Markdown download containing every validated term and an explicit unapproved/non-active notice. Test generated content and browser download; preserve disabled save/activation and make no network request.
- **Result:** `VERIFIED` locally. Three referral preparation policy tests pass, including every exported decision and the unapproved warning; TypeScript and production build pass; the focused Admin browser test confirms the named Markdown download and no mutation requests. The copy is a client-generated review artifact only. No database or provider operation ran.

## Phase 199 — Make finance integration gates explicit

### BUILD-181 — Show refund, reconciliation and tax gates separately

- **Before:** `/admin/payments` showed checkout, webhook, settlement/receipt and acceptance gates. Refund processing, provider reconciliation and tax/reporting requirements existed in the architecture backlog but were not separately visible in the operator readiness panel.
- **Plan:** add three independently unavailable readiness states and explain the evidence each requires. Keep provider credential presence separate and ensure no UI suggests payment/refund capability is connected.
- **Result:** `VERIFIED` locally. The focused readiness unit test, TypeScript check, production build and focused Admin payment browser case pass. The page renders six unimplemented server-finance gates and one unrun sandbox/staging gate, with no writes. This does not verify provider connectivity, settlement, refund, reconciliation or tax behavior; no database or provider operation ran.

## Phase 198 — Defer unverified Admin proposal persistence

### BUILD-180 — Keep proposal draft create and edit in page memory

- **Before:** Admin proposal preparation called POST/PATCH routes that directly created or updated proposal rows. The implemented writes had no live grant, RLS, ownership, numbering or audit acceptance, despite the structure-first requirement to defer unconnected mutations.
- **Plan:** preserve scoped recipient lookup and enquiry provenance, validate create/edit data locally and show a reviewed draft state without navigation or writes. Return authorization-aware no-store 410 from POST/PATCH until the proposal persistence contract is accepted. Update browser coverage for local preparation and the direct API guard.
- **Result:** `VERIFIED` locally. Six proposal draft policy tests, the production build and three focused browser cases pass. Browser coverage confirms recipient lookup, local draft review from both new and enquiry-linked flows, read-only issued terms and direct POST/PATCH rejection with no-store responses. No proposal, enquiry, database or provider state changed.

## Phase 197 — Defer unverified client commercial writes

### BUILD-179 — Keep proposal and agreement responses local until acceptance

- **Before:** Client document review called an unapplied commercial response RPC and exposed accept, decline and change actions when that RPC returned data. `POST /api/client/commercial` could invoke that candidate transaction or insert a project change request, despite the current structure-first sequence and absent live schema, grant, RLS and legal acceptance evidence.
- **Plan:** keep scoped document detail reads on the explicit table projection, hide unverified response history/actions, replace submission with a clearly local question/change draft, and return an authorization-aware no-store `410` from the mutation endpoint. Add browser coverage for local-only behavior and direct API rejection.
- **Result:** `VERIFIED` locally. Eight commercial policy tests pass; the production build and focused offline browser test pass. The browser check verifies local draft review, no client-triggered commercial POST, and an authorization-aware no-store `410` from direct API use. This deliberately withholds acceptance, decline and change-request persistence until the exact-version, ownership, legal-consent and audit transaction is verified. No proposal, agreement, change request, database or provider state changed.

## Phase 196 — Bound public enquiry request bodies

### BUILD-178 — Stream and cap contact JSON before external work

- **Before:** The public contact route called `request.json()` before trimming its individually bounded fields. An oversized request could therefore be buffered and parsed before Turnstile or rate-limit checks.
- **Plan:** read JSON in bounded streaming chunks with a 16 KiB UTF-8 ceiling, reject oversized declared or observed bodies with HTTP 413, and test malformed bodies plus the route's no-external-work rejection path.
- **Result:** `VERIFIED` locally. Three unit cases pass for valid UTF-8 JSON, chunked overflow cancellation, oversized declared length, malformed JSON and invalid UTF-8. Production build and the focused offline browser route test pass; the route returns 413 before outbound verification requests. This does not verify real Turnstile, Supabase rate limiting, enquiry persistence or email delivery.

## Phase 195 — Bound Paystack verifier input

### BUILD-177 — Reject oversized signed webhook payloads

- **Before:** The pure Paystack verifier checked the HMAC before JSON parsing and validated transaction fields, but accepted arbitrarily large raw strings for hashing and parsing. No webhook route exists yet to enforce an inbound body limit.
- **Plan:** cap verifier input at 64 KiB of UTF-8 before signature verification or JSON parsing and add a correctly signed oversized-body regression. Keep the verifier pure and do not add route or settlement behavior.
- **Result:** `VERIFIED` locally. The Paystack webhook policy unit tests confirm valid signatures still normalize charge facts and a correctly signed over-limit body fails as an invalid payload. No webhook, payment, database or provider state changed; any future route still needs a streaming request-body cap and durable event processing.

## Phase 194 — Clarify unverified invoice settlement

### BUILD-176 — Do not imply Paystack settlement is connected

- **Before:** The client invoice balance message said Meridian verifies payment after Paystack confirms the transaction, which implied a connected settlement flow even though checkout remains disabled and no live provider acceptance has been recorded.
- **Plan:** Explain that returning from a payment page does not confirm payment and that Meridian updates the balance only after settlement is verified. Preserve the disabled checkout behavior and add focused browser coverage.
- **Result:** `VERIFIED` locally. The focused invoice browser case asserts the new settlement guidance while the Paystack continuation remains disabled. No invoice, payment, database or provider state changed; webhook, settlement and staging acceptance remain open.

## Phase 193 — Distinguish unavailable meeting detail reads

### BUILD-175 — Hide draft preparation when current minutes cannot be checked

- **Before:** Admin meeting detail treated a failed parent meeting query as a missing record. A failed meeting-minutes query supplied `null` to the local draft editor, making an unknown existing record look like a new blank draft.
- **Plan:** render an unavailable parent state when the meeting query errors and reserve not-found for a successful empty result. Render the minutes editor only after its current read succeeds; show separate project-context read failures.
- **Result:** `VERIFIED` locally. The focused offline browser test confirms a failed parent query shows “Meeting unavailable,” a failed minutes query hides draft review controls and reports “Minutes unavailable,” and the existing meeting remains visible. TypeScript and production build pass. No meeting, minutes, project, database or provider state changed; live error behavior and RLS remain unverified.

## Phase 192 — Reject ambiguous Admin meeting time labels

### BUILD-174 — Do not use the server-local timezone as a fallback

- **Before:** Admin meeting list/detail formatting caught an invalid IANA zone and formatted with the server-local timezone. An invalid meeting timestamp could also produce an “Invalid Date” label, which looked like a scheduled time rather than unavailable evidence.
- **Plan:** share a formatter that requires a parseable timestamp and valid, bounded timezone; return a clear unavailable label on invalid input rather than falling back to machine-local time. Cover valid zones, invalid zones, missing zones and the Admin detail page.
- **Result:** `VERIFIED` locally. Eight portal overview policy tests pass, including the new timezone formatter cases. The focused Admin meeting browser case confirms an invalid stored zone displays “Meeting time unavailable” while unsafe URLs still have no clickable link. TypeScript and production build pass. No meeting or provider state changed; live timezone data remains unverified.

## Phase 191 — Page the Admin meeting register

### BUILD-173 — Keep meeting history bounded and failures visible

- **Before:** `/admin/meetings` fetched at most 100 rows in one register request and rendered query errors like “No meetings scheduled yet.” Project-choice failures for local meeting preparation were silently rendered as an empty project list.
- **Plan:** page 25 meeting records using stable start-time/ID ordering and one continuation sentinel; distinguish unavailable and empty meeting pages. If project choices fail, show that separate unavailable state and suppress the unverified choice form. Preserve local-only meeting preparation.
- **Result:** `VERIFIED` locally. The focused Admin meeting browser cases confirm 25 first-page rows, six on the next page, no extra-page link at the end and an alert for a failed third-page read; the existing scheduler preparation case still passes. TypeScript and production build pass. No meeting was created, updated, invited or deleted. Live booking authorization, project membership and RLS remain unverified.

## Phase 190 — Validate Admin meeting provider links

### BUILD-172 — Reject unsafe external meeting destinations

- **Before:** Client Portal meeting projections validated HTTPS links without embedded credentials, but Admin meeting detail inserted the raw stored `meeting_url` into an external anchor. A malformed or `javascript:` value could therefore be rendered as a clickable destination.
- **Plan:** share a bounded HTTPS-only, credential-free URL validator with Client Portal meeting projections; show an unavailable status for invalid stored values and add unit/browser regression coverage. Keep meeting records and provider behavior unchanged.
- **Result:** `VERIFIED` locally. Seven portal overview policy tests pass, including HTTP, `javascript:`, embedded credentials and oversized URLs. The focused Admin meeting browser test confirms an unsafe stored destination renders no external link. TypeScript and production build pass. No meeting, database or provider state changed; deployed URL validation and meeting access remain unverified.

## Phase 189 — Align invoice reads with finance.view

### BUILD-171 — Separate invoice review from finance management

- **Before:** Admin invoice list and detail reads used the shared `requireFinanceAccess()` helper, which requires `finance.manage`. The screens are read-only, while the Admin payment register already uses the narrower `finance.view` permission.
- **Plan:** introduce a read-only finance access helper and use it for Admin invoice list/detail loaders; keep the Finance overview's existing manage permission. Extend offline browser coverage to confirm a staff profile with `finance.view` can read invoices while mutation controls remain absent.
- **Result:** `VERIFIED` locally. The focused Admin invoice browser case confirms pagination, error/empty distinctions and that the `finance.view` staff fixture can read invoice list and detail without write controls. The invoice-generation route remains a private/no-store `410`; no invoice record changed. TypeScript and production build pass. Deployed role grants, table privileges and RLS remain unverified.

## Phase 188 — Keep client invoice detail exact

### BUILD-170 — Avoid floating-point conversion for finance display decisions

- **Before:** Client invoice detail converted validated decimal totals, balances, discounts, tax and line-item quantities through JavaScript `Number` to decide what to show or render. Large quantities could display rounded, even though money itself used an exact formatter.
- **Plan:** use validated decimal-string positivity checks for conditional finance sections, render quantity strings without numeric conversion, and add unit/browser coverage beyond the safe integer range. Preserve existing amounts and disabled checkout behavior.
- **Result:** `VERIFIED` locally. Seven client-invoice policy tests pass, including exact positive/zero/invalid amount checks. The focused offline portal invoice test renders `Qty 9007199254740993.01` exactly, and existing payment review remains disabled with zero payment writes. TypeScript and the production build pass. No invoice, payment, database or provider state changed.

## Phase 187 — Page the Admin invoice register

### BUILD-169 — Add bounded invoice history navigation

- **Before:** `/admin/invoices` fetched only the latest 50 records and offered no route to older invoice history. It could not distinguish an unavailable later page from an empty history because later pages did not exist.
- **Plan:** fetch 50 invoices plus a one-row continuation sentinel using stable offset and ID ordering; validate page input, add previous/next navigation, and show failures separately from empty pages. Extend the offline fixture and browser coverage; do not add invoice mutations.
- **Result:** `VERIFIED` locally. The focused offline browser case confirms 50 first-page rows, a three-row second page, no next link on the last page, and an unavailable state when the next bounded query fails. Existing invoice detail checks still pass in the same case, and it observes no writes. TypeScript and production build pass. No invoice or database state changed; deployed ordering/schema/RLS remain unverified.

## Phase 186 — Separate Paystack implementation and acceptance status

### BUILD-168 — Label unfinished integration gates precisely

- **Before:** the Admin Payments page labeled the checkout initializer, signed webhook, atomic settlement and sandbox/staging acceptance as “Not verified.” That phrasing obscured whether work was missing from this checkout or had been implemented but not accepted externally.
- **Plan:** label the first three as not implemented and the final staging gate as not run, retaining a verified state for any future implemented gate. Update the offline browser assertion and document that these are source-level labels, not provider readiness evidence.
- **Result:** `VERIFIED` locally. The focused offline Admin payment browser test confirms three “Not implemented” labels, one “Not run” label, and no payment or other write requests. The production build and TypeScript pass. No provider or database operation occurred; integration and staging acceptance remain open.

## Phase 185 — Give payment return errors safe next steps

### BUILD-167 — Link recorded and unavailable returns to billing follow-up

- **Before:** the payment-return status component could report that an authorized record was unavailable but did not point to billing history or a support channel. When a matching invoice ID was available, it linked to the general invoice page rather than the recorded payment and receipt history.
- **Plan:** link a returned invoice to its payment/receipt history; keep billing history available; offer a support preparation link only for unavailable or exhausted checks. Add focused offline browser assertions and keep all payment state read-only.
- **Result:** `VERIFIED` locally. The focused payment-return browser check confirms billing history and support recovery links on an unavailable response, payment/receipt history on a recorded invoice, recovery on manual recheck, and zero write requests. `npm run build` passes TypeScript and the production build. No database, invoice, payment or provider state changed. Paystack settlement and live acceptance remain unverified.

## Phase 184 — Show scoped project change request history

### BUILD-166 — Add a client-safe change order register to project detail

- **Before:** clients could prepare a change request, but the project overview did not show earlier requests or a recorded client-facing response. Clients lacked a clear view of whether Meridian had received or was reviewing a requested change.
- **Plan:** read at most 25 records by verified project ID; validate ownership, required client-safe fields, status and date; project an allowlisted status and explicitly client-facing message while omitting internal notes, actors and raw cost values. Add policy/browser coverage and explain that a request is not an approval or project change. Do not add writes or SQL.
- **Result:** `VERIFIED` locally. Nine portal policy tests pass, including rejection of another project and omission of internal notes/raw cost. The focused browser case displays the request status and recorded client-facing response while excluding those private fields. TypeScript, production build and `git diff --check` pass. No database or project state changed; deployed change_requests schema and RLS remain unverified.

## Phase 183 — Keep project conversation links scoped

### BUILD-165 — Filter the client inbox to its linked project

- **Before:** project workspaces and commercial review pages linked to `/portal/messages?project=...`, but the inbox ignored the project query parameter and showed every eligible conversation. A project-specific entry point did not preserve its context.
- **Plan:** validate the project against the authenticated account/organization project scope, filter the bounded conversation query to that project, preserve a clear project title/back link and add browser coverage for valid and foreign project references. Do not change message writes, schema or notification behavior.
- **Result:** `VERIFIED` locally. The focused offline browser case returns only the project's active conversation and denies an out-of-scope project without exposing its thread. TypeScript and production build pass. No message write or database change occurred. Deployed project membership and RLS remain unverified.

## Phase 182 — Keep unverified portal replies local

### BUILD-164 — Remove direct client message inserts

- **Before:** the portal reply composer inserted directly into `messages` with the browser Supabase client, while generic communication API routes were gated and deployed membership, RLS, audit and notification delivery were not verified. The UI could still perform an unverified write.
- **Plan:** replace direct insertion with bounded local message review, preserve editability and validation, disable send, and update the browser test to assert no request occurs. Keep message history read-only and do not change schema or stored records.
- **Result:** `VERIFIED` locally. Six communication policy tests pass. Focused browser coverage confirms the reply draft can be reviewed and edited, send remains disabled, and no request is made. Source search finds no direct message insert in the portal composer. TypeScript and production build pass. No message or notification write occurred; live membership/RLS, audit and delivery acceptance remain open.

## Phase 181 — Show client-visible project update history

### BUILD-163 — Add a scoped, bounded update read to the client project

- **Before:** the client project workspace showed a current status message and milestone/task list, while its dedicated project update records were absent. Clients could not review the sequence of updates Meridian explicitly shared with their project.
- **Plan:** add a bounded query scoped to the current project and allowlisted client visibility values, validate each projected row and show an independent unavailable state; add unit and offline browser coverage proving internal update content is omitted. Do not add write operations or SQL.
- **Result:** `VERIFIED` locally. Eight portal policy tests pass, including rejection of another project's row, internal visibility and missing content. Focused offline browser cases show the client-visible update, omit the internal update and prove a failed update query renders an unavailable state instead of an empty history. TypeScript and production build pass. No SQL or update mutation occurred. Deployed project_updates schema, client RLS and live query behavior remain unverified.

## Phase 180 — Require a structured client delivery review

### BUILD-162 — Add scope, deliverable, handoff and open-item checks

- **Before:** preparing delivery approval required one general confirmation and notes. The review route does not load project-specific acceptance criteria, handoff records or open issue state, so the single confirmation could overstate what the page had asked the client to inspect.
- **Plan:** add four explicit local checklist confirmations for agreed scope/criteria, delivered work/files, handoff and open change requests/issues; disclose that project-specific criteria are not displayed; validate all checks before preview; extend unit and browser coverage. Keep submission disabled and make no database or project change.
- **Result:** `VERIFIED` locally. Unit coverage confirms each approval prerequisite and rejects an unchecked handoff item. The focused offline browser case confirms the four checks block review until all are selected, submission stays disabled, and no POST occurs. TypeScript and production build pass. The page still does not contain project-specific acceptance evidence, and no client decision, SQL, project status or provider state changed.

## Phase 179 — Add acceptance and handoff criteria to delivery templates

### BUILD-161 — Prepare client review and closeout checkpoints

- **Before:** delivery template preparation captured outcomes, milestones, starter tasks, role coverage and client visibility but did not capture how client acceptance would be evaluated or what must be handed over at project closeout.
- **Plan:** add bounded, unique line-item fields for observable client acceptance criteria and handoff checklist; validate and show them in the local review; extend unit and offline browser coverage; update the implementation blueprint. Keep template save/copy unavailable and do not write project or database state.
- **Result:** `VERIFIED` locally. The template preview now displays both new lists, and preparation rejects a missing criterion or more than 12 closeout items. Both policy tests, the focused offline template browser case, TypeScript and production build pass. The browser case confirms editability and that no write request occurs. No SQL, project mutation or provider operation occurred; durable template versioning, approval and project application remain open.

## Current integration gate

Structure-first work is active. SQL changes and live database checks are deferred. The historical open-item table below has been reconciled against the current approved role model and static migration review: it is not a runbook for applying old SQL or promoting an account. The user-approved roles are `super_admin`, `admin`, `staff`, and `client`; V9's historical `founder` references do not authorize a new role assignment. Live state must be re-established from current database evidence during integration.

## Phase 178 — Show current task assignment context

### BUILD-160 — Render task assignees safely in project delivery

- **Before:** the Admin delivery list queried task status and visibility but omitted `assigned_to`, so operators could not review who owned a recorded project task.
- **Plan:** select the assigned profile key in the bounded task read, deduplicate and cap profile-name lookup to the visible 100 tasks, show a validated name or explicit unassigned/unavailable state, and never render raw IDs. Add offline browser coverage. Do not change task data or assignment state.
- **Result:** `VERIFIED` locally. Bounded task rows now include `assigned_to` and resolve distinct profile names from the selected project. The UI shows a named assignee, Unassigned, or Assignee unavailable, and never renders the raw profile ID; profile read failure is called out separately. Two focused browser cases verify named assignment review, no writes, and hidden unresolved identifiers. TypeScript and production build pass. No task/assignment changed and no live database check was run.

## Phase 177 — Open project documents through the private-file gateway

### BUILD-159 — Add authorized file opening to the Admin project documents tab

- **Before:** the bounded Admin project document list displayed metadata but explicitly said document opening was unavailable, even though other authorized invoice and Portal views use the existing short-lived file gateway.
- **Plan:** add the existing `DocumentOpenButton` only for active/issued document records. Keep other states unavailable. Verify the browser sends only the document ID and download mode to the gateway and displays recoverable open behavior; do not read storage paths, call the live function, change a document or modify storage policy.
- **Result:** `VERIFIED` locally. Active/issued project document rows use the existing `DocumentOpenButton`; other states remain closed. The focused browser case confirms only `{document_id, download}` is sent to the private-file gateway and the gateway-returned HTTPS URL is exposed as the fallback link. TypeScript and production build pass. No live Edge Function, storage object or policy was called; deployed authorization, audit behavior and signed-link lifetime remain unverified.

## Phase 176 — Prepare task assignee within project roster

### BUILD-158 — Add a bounded, local assignee choice to task preparation

- **Before:** project task preparation covered milestone, visibility, titles, description and due date but had no assignee field, despite assignments being a required delivery feature.
- **Plan:** load at most 50 active member profile IDs for the current project only when the actor can manage projects. Offer a local assignee choice only when the bounded roster and every required profile name load and validate; otherwise keep task drafting available but disable assignment. State that employment/contractor engagement, department, capacity and assignment eligibility remain unverified. Add an offline browser assertion and update the blueprint. Do not write a task, assignment or SQL.
- **Result:** `VERIFIED` locally. Task preparation now offers a planned assignee from a bounded list of active project membership records, using profile names; missing/oversized roster or incomplete name lookup disables assignment while preserving the unassigned draft path. The focused browser case selects a real fixture roster member in the local review and confirms no write request. TypeScript and production build pass. No task, assignment, SQL or live state changed; employment/contractor, department, scope and capacity checks remain open.

## Phase 175 — Gate unverified communication and notification APIs

### BUILD-157 — Disable unconsumed messaging, preference, invitation and escalation routes

- **Before:** generic messaging routes could create/edit/delete messages, memberships, mentions and notifications; separate routes could add meeting attendees and send Resend email, update notification read state/preferences, or create AI escalation/support records. Repository search found no app callers; the visible screens use scoped server loaders and local preparation. Their live RLS and atomic delivery contracts are unverified.
- **Plan:** retain authentication or the existing Admin permission check, then return private/no-store `410` before business data or provider operations. Leave the separate secret-protected notification dispatcher unchanged. Add offline route coverage and update the blueprint. Do not send email or change SQL/data.
- **Result:** `VERIFIED` locally. All 25 authorized calls across the project, HR, AI, communications, membership, meeting invite, notification and preference endpoints return private/no-store `410`; a client without the required Admin permission still receives `403`. The focused browser regression, TypeScript and production build pass. The secret-protected notification dispatcher was not invoked. No business data, SQL, email or provider state changed. Repo search found no app callers for the gated routes; external callers cannot be inventoried from this checkout.

## Phase 174 — Gate unverified project, HR, and AI endpoints

### BUILD-156 — Disable unconsumed generic operational routes

- **Before:** `/api/admin/project-ops`, `/api/admin/tasks`, and `/api/admin/hr` had no in-repository UI callers but could perform generic writes or broad reads against project/HR records. `/api/admin/ai/settings` and `/api/admin/ai/alerts` were likewise unused; their service-role routes read or changed settings and acknowledgements without a verified usage ledger, provider contract, or audit path.
- **Plan:** preserve each route's relevant Admin permission check, then return private/no-store `410` before business-table or provider operations. Keep `401`/`403` for unsigned or unauthorized callers. Add offline browser coverage and document the integration gates. Do not change SQL, data, provider settings, or the visible preparation screens.
- **Result:** `VERIFIED` locally. All 13 authorized GET/POST/PATCH/DELETE route checks return private/no-store `410`; a client without the required permission receives `403`. The focused browser regression, TypeScript, production build, and all 226 unit tests pass. No project/HR/AI business operation, SQL change, or provider call occurred. Repo search found no application callers; external callers cannot be inventoried from this checkout.

## Phase 173 — Gate generic content publication

### BUILD-155 — Disable the unused public-content state endpoint

- **Before:** `/api/admin/content/publish` had no in-repository caller, but any account with `content.publish` could directly patch content status and `published_at`, bypassing the local preparation screens and without verified version, consent, approval separation or audit behavior.
- **Plan:** preserve authentication and publishing permission checks, then return private/no-store `410` before any data read or update. Return `403` for signed-in accounts without publishing permission. Add an offline browser regression, and update the blueprint/workflow docs. Do not publish content or change database state.
- **Result:** `VERIFIED` locally. The generic route returns non-cacheable `410` to authorized publishers and `403` to a signed-in client before reading or updating a content table. The focused browser case covers both actors; the production build and TypeScript compilation pass. Static search found no in-repository callers. No content, SQL or live database state changed.

## Phase 172 — Gate unverified document mutations

### BUILD-154 — Disable unused document/version and acknowledgement APIs

- **Before:** the repository had no UI callers for `/api/documents` or document version routes, but authenticated users could list documents with `select("*")`, upload to several buckets, and append/update version records in separate writes. The unused acknowledgement API accepted a caller-selected version without checking it matched the currently published version. Storage and direct RLS contracts are unverified in this phase.
- **Plan:** preserve existing authorized file opening, but require authentication then return private/no-store `410` from generic document list/upload/version endpoints and the acknowledgement write before any table/storage operation. Add offline browser coverage and reconcile all affected docs. Do not change SQL, storage policies or existing records.
- **Result:** `VERIFIED` locally. Authenticated requests to document list, upload, version reads/writes and resource acknowledgement now receive non-cacheable `410` before table or storage operations; unsigned requests receive `401`. The focused browser test covers all five calls with offline auth. The production build and TypeScript compilation pass. Static caller search found no in-repository consumers of these disabled APIs. Existing authorized document opening is preserved. External callers cannot be inventoried from this checkout; no SQL, storage policy or live record was inspected or changed.

## Phase 171 — Add isolated browser CI coverage

### BUILD-153 — Run browser regressions in GitHub Actions

- **Before:** GitHub Actions ran unit, type and database-contract jobs but omitted the existing Playwright browser suite. A future regression in a connected screen could therefore pass CI despite local browser coverage.
- **Plan:** add a separate bounded CI job that installs Chromium and runs `npm run test:browser` with test-only invalid-host Supabase and Turnstile public bindings. Keep provider calls in the suite routed through its offline provider; do not use production secrets or live services. Update the blueprint and verify the YAML, offline build and a focused browser test.
- **Result:** `VERIFIED` locally. The workflow parses as YAML, the production build succeeds with only the test bindings, and the focused Admin Finance browser test passes using those same bindings. The workflow job is configured to install Chromium and run the full 113-case browser suite. No live database/provider request was made; GitHub-hosted execution will be verified when the workflow runs.

## Phase 170 — Refresh vulnerable dependencies

### BUILD-152 — Patch current audit findings without a major upgrade

- **Before:** a fresh npm audit reported the pinned Next.js 16.3.8 affected by multiple current advisories, including a critical severity finding, plus moderate advisories in `postcss-selector-parser` and `semver`.
- **Plan:** update Next.js to the audit's fixed 16.5.3 release while preserving an exact version pin, apply non-major transitive fixes, then check the audit, unit tests, TypeScript, production build and focused browser coverage. Do not force a major update.
- **Result:** `VERIFIED` locally. `package.json` and `package-lock.json` pin Next.js 16.5.3 exactly; npm audit reports zero vulnerabilities, including the two moderate transitive findings. The 226 unit tests, clean TypeScript check and production build pass. The full 113-case browser run initially passed 111 cases and exposed two stale fixture cardinality/navigation assertions; after correcting the expected three leave records, four second-page resources and waiting for the detail URL, both focused cases pass. Thus all 113 browser cases passed across the full and focused runs. No application records, SQL or environment settings changed.

## Phase 169 — Reconcile role evidence in implementation docs

### BUILD-151 — Remove stale live-role and helper divergence claims

- **Before:** the schema document labelled application compatibility aliases as observed live roles and described candidate migration helpers without making their unapplied status clear. Blueprint B02 still described divergent Admin role checks and omitted employment-state enforcement, despite current finance and workflow paths sharing `access-policy.ts` checks.
- **Plan:** label role aliases and migration helpers as application/candidate evidence only, remove unsupported live-role assertions, and update B02 to match current global guard behavior and its remaining scope limits. Do not query or change Supabase.
- **Result:** `VERIFIED` by source inspection and `git diff --check`. The schema documentation now distinguishes app aliases and unapplied migration helpers from live evidence. B02 records shared global checks and the remaining scoped/conditional-grant integration gaps. No SQL or database access occurred.

## Phase 168 — Gate generic Admin finance operations

### BUILD-150 — Close generic resource and state-transition finance paths

- **Before:** the retired `/api/admin/finance` path was blocked, but `/api/admin/resources/[resource]` still accepted Finance resource names and supported broad reads and writes, and `/api/admin/workflows` accepted finance table names for state transitions. These paths could bypass the structure-first Finance preparation screens.
- **Plan:** require the corresponding Finance permission, then return private/no-store `410` for generic finance resource reads/writes/deletes and finance workflow transitions before any database operation. Leave non-finance routes and dedicated Finance read screens unchanged. Add offline browser coverage for all generic resource verbs and four workflow tables; no SQL or provider requests.
- **Result:** `VERIFIED` locally. Finance resource names are marked unavailable through generic operations. Authorized requests receive non-cacheable `410`; client requests remain permission-gated with `403`. The focused Admin Finance browser test covers GET/POST/PATCH/DELETE across all five Finance resource names and workflow POSTs for invoices, expenses, adjustments and refunds; all return `410` without a table operation. It also verifies client denial and `no-store`. TypeScript, production build and all 226 unit tests pass. No database, SQL, payment or provider operation was performed; direct Supabase access policies remain unverified.

## Phase 167 — Narrow Admin invoice detail reads

### BUILD-149 — Render validated exact invoice line items

- **Before:** Admin invoice detail used `select("*")` on invoice, item, payment and receipt tables, passed unused raw item data to the page, and did not display the fetched line items.
- **Plan:** select only displayed invoice/payment/receipt fields and explicit invoice-item fields; validate line item IDs/parent relationship, bounded description and exact decimal quantity/money; show the validated values without binary rounding or provider/actor metadata. Add focused policy/browser coverage; do not mutate invoices or change SQL.
- **Result:** `VERIFIED` locally. The Admin detail now selects explicit invoice, invoice-item, payment and receipt columns instead of `*`. Invoice items must match the requested invoice, pass ID/text bounds and use exact decimal strings before rendering quantity, unit price, tax and line total. The focused browser case confirms those exact values render while the fixture's private item field stays out of the page. TypeScript, production build and all 226 unit tests pass. No invoice, payment, receipt, SQL or live database state changed.

## Phase 166 — Defer unverified invoice issuing and generation

### BUILD-148 — Keep Admin invoice actions read-only until their contracts are verified

- **Before:** the Admin invoice detail directly invoked the recovered `issue_invoice` RPC and a proxy to the externally deployed `generate-invoice-document` Edge Function. The baseline confirms only the RPC signature; its body/grants were not executed for recovery, and the Edge Function implementation is absent in this checkout.
- **Plan:** remove both active UI actions, display an explicit unavailable state, and make the authorized generation proxy return private/no-store `410` without contacting Supabase. Keep invoice/receipt reads and already-linked authorized document opening. Add browser coverage for draft invoice action absence and proxy rejection; do not change SQL, grants or invoice records.
- **Result:** `VERIFIED` locally. Draft and issued invoice pages render read-only action status; no Issue/Generate controls remain, and already-linked document opening is preserved. The generation API returns `410` for an authorized finance user without contacting the Edge Function. The focused invoice browser case confirms the draft warning, action absence, API response and no page-triggered writes. TypeScript, production build and all 224 unit tests pass. The `issue_invoice` RPC's direct database grants remain unknown and were not changed because SQL integration is deferred.

## Phase 165 — Retire generic Admin finance CRUD

### BUILD-147 — Disable unconsumed generic finance reads and writes

- **Before:** `/api/admin/finance` had no in-repository caller but exposed `select("*")` reads and generic create/update/status mutations over invoices, items, expenses, adjustments, refunds and tax records, bypassing the dedicated review/preparation screens' boundaries.
- **Plan:** return a private/no-store `410` for authenticated Finance Managers and retain `403` for users without `finance.manage`; remove generic database reads and mutations. Keep the scoped read-only registers and workflow-specific implementations unchanged. Verify GET and POST cannot proceed and run TypeScript/build/browser checks. No SQL or live database operation.
- **Result:** `VERIFIED` locally. Authenticated `finance.manage` GET and POST requests now receive private/no-store `410` responses and cannot reach any table operation; unauthorized requests retain `403`. The generic route has no in-repository callers. Scoped finance screens and APIs were not changed. The focused Admin Finance browser case confirms the retired read/write responses; the production build and all 224 unit tests pass. No finance record, SQL or live database state changed. External callers, if any, are not observable from this repository and would need to move to a purpose-specific verified API.

## Phase 164 — Make indemnity review questions explicit

### BUILD-146 — Split indemnification scope and procedure for counsel review

- **Before:** the Admin legal page displayed the supplied unapproved indemnification clause and one broad indemnity/liability checklist item, without separate prompts for claim scope and defense/settlement process.
- **Plan:** add specific counsel-review questions for covered claims/losses and treatment of supplied content/misuse/breach, plus notice/cooperation, defense control, settlement consent and the interaction with Meridian's own acts/liability limits. Keep them as questions only; do not draft new operative language, approve, publish or record consent. Verify Admin rendering and a local checklist review with zero writes.
- **Result:** `VERIFIED` locally. The checklist now asks counsel separately about covered third-party claims/losses and supplied-content, misuse and breach treatment, then notice/cooperation, defense control, settlement consent and interaction with Meridian's acts/liability limits. The clause itself is unchanged and remains visibly unapproved. TypeScript, the production build, all 224 unit tests and the focused Admin browser case pass; the browser review remains local and sends zero write requests. No legal interpretation, approval, publication, acceptance or durable record was produced.

## Phase 163 — Defer unverified meeting creation

### BUILD-145 — Prepare a client meeting without inserting a booking

- **Before:** the Admin meeting scheduler inserted directly into `project_meetings`, mapping project ownership and storing local datetime input as UTC without verified project membership, availability, notification or RLS contracts.
- **Plan:** replace direct Supabase work with a bounded local meeting draft; validate project selection against current choices, allowed meeting/provider values, ordered local wall-clock date/time, IANA timezone and safe optional HTTPS link; state explicitly that preparation does not reserve a slot, notify attendees or create/update a record. Test valid/invalid drafts and the Admin no-write flow. Do not change SQL or make availability claims.
- **Result:** `VERIFIED` locally. The scheduler no longer imports a Supabase client or performs a read/write. Its local review validates the chosen current project, meeting/provider, ordered local date/time, IANA timezone, safe optional HTTPS join URL, title and agenda; it says no record, reservation or invitation was created. Three policy tests pass, TypeScript and the production build pass, and the focused Admin browser flow passes with zero POST/PUT/PATCH/DELETE requests. No availability, attendee scope, SQL, live RLS, booking, invitation or provider behavior was exercised.

## Phase 162 — Defer unverified meeting minutes writes

### BUILD-144 — Keep Admin minutes workflow local during structure-first work

- **Before:** the Admin minutes editor still called Supabase directly to save and transition draft/review/approval/publication states, even though this phase defers unverified workflow writes and live RLS acceptance.
- **Plan:** retain the bounded safe read and editor fields, convert save to an explicit local review state, disable persistence and all workflow transitions, and verify the proposed text can be reviewed without any write request. Keep no status/approval/publication claims and make no SQL changes.
- **Result:** `VERIFIED` locally. The editor now retains changes only in component memory and offers a local review that says no draft was saved or shared. The Save draft control and only the transitions relevant to the recorded state are disabled; the component no longer imports a Supabase client or calls a write method. The focused Admin meeting browser regression verifies local review, visible prepared text, disabled save/archive actions and zero write requests. The production build (including TypeScript) passes. No SQL, live RLS, durable approval or publication behavior was exercised.

## Phase 161 — Limit Admin meeting minutes data

### BUILD-143 — Keep unused minute metadata out of the client component

- **Before:** the Admin meeting detail and minute save/transition responses used `select("*")`, passing unused actor and publication metadata into a client component.
- **Plan:** use one explicit minutes projection for the server read and all existing component responses; adapt the offline provider to honor selected columns and verify the Admin review does not receive unused actor metadata. Preserve current meeting/minute workflow behavior and do not run a live mutation or alter SQL.
- **Result:** `VERIFIED` locally. The Admin meeting detail and the existing minutes draft/save/transition responses now share an explicit nine-column projection (`id`, meeting relationship, editor fields, client visibility and status); actor and publication metadata are not passed to the browser. The offline provider now honors selected columns, and the new Admin regression confirms saved summary visibility, actor metadata omission and no writes. Both the new Admin case and existing Client meeting scope/privacy regression pass; all 221 unit tests and the production build/TypeScript pass. No live minutes mutation, approval or RLS behavior was exercised.

## Phase 160 — Minimize Admin finance overview projections

### BUILD-142 — Select only displayed finance summary fields

- **Before:** `/admin/finance` fetched provider references, refund reasons and expense/adjustment descriptions that the overview did not display. These extra fields were not needed for any rendered section.
- **Plan:** narrow each existing bounded read to the exact IDs, amount/currency/status and date/category fields actually rendered; preserve per-section failures and exact decimal display. Update the offline failure fixture to identify the bounded overview request without depending on an unnecessary private field. Verify the finance browser regression and check the source query projections. Do not alter schemas, financial values or any write path.
- **Result:** `VERIFIED` locally. The Finance overview now requests only `id`, exact amount/currency, status, created date and the rendered category/type fields; unused provider references and free-text reason/description fields are no longer selected. The targeted Admin Finance browser regression passes after its simulated refund failure was decoupled from the removed `provider_reference` projection. The production build (including TypeScript) passes. No live Supabase query, RLS behavior or financial mutation was tested.

## Phase 159 — Fail closed on malformed reconciliation dates

### BUILD-141 — Keep uncertain timestamps out of finance review

- **Before:** the Admin reconciliation projection converted any malformed non-null `created_at` or `resolved_at` value to `null`. The screen then displayed the same state as a genuinely absent date, which could hide uncertain resolution evidence.
- **Plan:** preserve `null` only for a source `NULL`, require non-null timestamps to be valid full ISO timestamps, and fail the exact projection on malformed or missing date values. Keep provider event details and amounts omitted; do not resolve records or change financial data. Add policy coverage for actual nulls, valid timestamps and malformed dates.
- **Result:** `VERIFIED` locally. `adminReconciliationRecord` preserves explicit `NULL` values for optional resolution dates and rejects malformed, missing or impossible non-null timestamp evidence (including JavaScript-normalized dates such as February 30). Provider IDs, amounts, notes and actor fields remain excluded. Focused reconciliation policy tests pass; all 221 unit tests, TypeScript and the production build pass. Structural notes now match the PM cover-period and reconciliation-date behavior. No browser mutation, live database, RLS, provider or settlement behavior was exercised.

## Phase 158 — Check PM leave against a proposed cover period

### BUILD-140 — Review planned PM cover dates against approved leave

- **Before:** the Admin Project Team showed approved leave only for the current UTC date. The PM cover preparation had no proposed coverage period, so it could not flag recorded leave during the period under review.
- **Plan:** read bounded approved leave intervals only for current primary/backup PM references and only when the reviewer has `hr.view`; add required cover start/end dates; review inclusive overlap for the proposed primary and backup with a clear unknown/no-record distinction. Keep possible assignments limited to existing project references and recording disabled. Test overlap boundaries, malformed/foreign dates, unavailable HR data and no writes. Do not claim general availability or change assignments.
- **Result:** `VERIFIED` locally. The Team tab now loads only approved leave date intervals for current primary/backup PMs under `hr.view`, bounded to 100 records; its existing current-date indicator uses the same bounded evidence. The local cover plan requires an ordered start/end date and reports whether approved leave overlaps each proposed PM's period, with no-overlap explicitly not treated as availability. Private leave type/reason fields are omitted, and save/assignment changes remain unavailable. All 221 unit tests, the production build/TypeScript and the focused browser test pass; browser coverage confirms overlap display, private-reason omission and no writes. No HR/database/RLS, engagement, workload or general availability claim was verified.

## Phase 157 — Centralize permission decision preparation rules

### BUILD-139 — Unit-test assigned, pending and non-self decision eligibility

- **Before:** the permission detail component checked pending status, current approver assignment and self-review inline. Browser coverage exercised the main path, but those governance rules had no reusable pure policy tests for unassigned/mismatched approvers or terminal statuses.
- **Plan:** extract eligibility and bounded recommendation-reason validation into a pure preparation policy, keep the server permission gate and local-only UI, and cover self-review, assignment, pending status, decision values and reason bounds. Do not record a decision, issue a grant, or claim database governance enforcement.
- **Result:** `VERIFIED` locally. `permissionDecisionEligibility` centralizes non-self requester, pending-state, current-approver and assigned-reviewer requirements; `preparePermissionDecision` validates approve/decline and trims a 10–1,000-character reason. The existing Admin detail uses this policy while retaining its server permission gate and disabled record action. All 219 unit tests, TypeScript, the production build and the focused permission decision browser case pass; the browser case confirms self-review is blocked and no writes occur. This is local preparation only, not a durable approval chain or database enforcement.

## Phase 156 — Validate permission grant timestamps

### BUILD-138 — Fail closed on malformed grant dates

- **Before:** `permissionGrantRecord` accepted arbitrary date strings for grant start/expiry/revocation. On the detail page, `Date.parse` of a malformed expiry yields `NaN`, so it could be treated as not expired and enter local revocation preparation.
- **Plan:** validate optional grant timestamps with the existing strict operations timestamp parser, reject malformed values at projection time, and add policy tests for valid nullable and malformed date fields. Do not reinterpret grant effectiveness or write access changes.
- **Result:** `VERIFIED` locally. `permissionGrantRecord` now applies the existing optional operations timestamp validation to start, expiry and revocation dates, so malformed values fail the exact detail load before they can be considered for local revocation preparation. The new policy case covers valid values, nulls and malformed timestamps. All 217 unit tests, TypeScript, the production build and the focused Admin detail browser test pass. No grant, effective access or database state changed.

## Phase 155 — Add safe Admin payment detail review

### BUILD-137 — Link recorded payments to a bounded detail view

- **Before:** the Admin payment register displayed safe bounded summaries, but a payment record had no exact Admin detail screen for reviewing its recorded invoice/milestone link, amount and dates together.
- **Plan:** add a `finance.view`-gated UUID detail route that selects only columns already used by the register, validates one returned record, distinguishes unavailable from missing, and states that recorded status/date do not verify settlement. Link from the register and cover safe fields, client denial, provider-field omission and no writes. Do not query guessed receipt/provider columns or mutate finance data.
- **Result:** `VERIFIED` locally. `/admin/payments/[id]` is protected by `finance.view`, validates the route ID and one returned projection, and distinguishes query failure from missing rows. The page reuses the existing exact amount formatter, shows the recorded invoice or milestone link and dates, omits provider metadata, and has no mutation controls. The focused browser test confirms detail navigation, provider-field omission, client denial and no writes. All 216 unit tests, TypeScript and the production build pass. No payment/receipt evidence, settlement, SQL or live RLS was verified.

## Phase 154 — Prepare permission grant revocation review

### BUILD-136 — Add reasoned local revocation review

- **Before:** the exact grant detail was read-only and simply stated revocation was unavailable. Authorized Admins had no structured, reasoned review step for an eligible recorded grant.
- **Plan:** add a permission-gated local revocation review for grants not recorded as revoked/expired, require a bounded reason, show the permission/user/scope being reviewed, and keep recording disabled. Cover invalid/ineligible policy input, exact detail behavior and absence of writes. Do not mutate grants, call generic workflow updates, assert current effective access or alter SQL.
- **Result:** `VERIFIED` locally. The detail screen prepares a reasoned review in component memory for eligible records and explicitly confirms that no permission, grant or audit state changed. Revoked/expired grants do not show the form. All 216 unit tests, the production build/TypeScript and the focused Admin detail browser test pass; the browser case verifies the review state and no mutation requests. No live grant effectiveness, atomic revocation, audit or deployed RLS was verified.

## Phase 153 — Normalize client referral status labels

### BUILD-135 — Match the Admin and Portal status projection

- **Before:** Admin referral records trim surrounding whitespace before display, while Client referral status labels received the raw string. Equivalent padded status values could produce different labels between the two surfaces.
- **Plan:** trim the already validated client referral status before applying its existing allowlisted label map. Keep unknown values generic, preserve the private amount/project boundary and do not change any commission or payout record.
- **Result:** `VERIFIED` locally. Client referral labels trim status before the existing allowlisted mapping; unknown values still produce the generic label, and amount/project privacy is unchanged. The focused policy case and referral browser regression pass, along with all 215 unit tests, TypeScript and the production build. No referral or payout record changed; active terms and payment evidence remain unverified.

## Phase 152 — Normalize client meeting status handling

### BUILD-134 — Keep meeting labels and join gates aligned

- **Before:** meeting status labels used normalized text, but the join gate used an exact raw string. A known status with case, whitespace or separator variation could display as a known meeting state but withhold its valid join action.
- **Plan:** normalize the recorded meeting status once and use it for both known labels and the existing joinable states. Unknown and terminal statuses remain non-joinable. Preserve time, URL, project and organization checks; do not create or change a booking.
- **Result:** `VERIFIED` locally. The meeting projection uses one trimmed, lowercase, separator-normalized status for its label and scheduled/confirmed/in-progress join gate. All 215 unit tests, TypeScript and the production build pass. The focused browser regression uses a whitespace-padded uppercase `CONFIRMED` fixture and confirms the known label, valid HTTPS join link, safe minutes and existing scope guards. No booking or meeting data changed; live meeting/RLS evidence remains separate.

## Phase 151 — Reconcile communication performance notes

### FIXLOG-005 — Replace the stale conversation-loader claim

- **Before:** the blueprint said `getPortalConversations` loaded history across every conversation and claimed many Portal lists lacked pagination. That helper is absent from this checkout; current Portal communication loaders page lists and selected-thread history.
- **Plan:** inspect current message/conversation reads and callers, replace the stale statement with the actual bounded query behavior, and retain the separate generic API projection/security review as open. Do not alter schema, RLS or an API whose external callers are unknown.
- **Result:** `VERIFIED` by source search. Portal conversation records are paged by 25 and one selected thread returns at most 50 messages. The separate generic `/api/communications` route caps reads at 100, uses broad `select("*")`, and has no in-repository caller; direct-access/RLS and retirement remain open. No code or database behavior changed.

## Phase 150 — Normalize client conversation reply status

### BUILD-133 — Align status labels and reply gating

- **Before:** conversation labels recognized exact lowercase status strings, and reply access used a separate exact comparison. A known `open` status with surrounding whitespace or different casing was shown as unknown and could not be replied to.
- **Plan:** normalize only the recorded status by trimming and lowercasing, use that value for both known labels and the existing open-only reply gate, and verify unknown values remain non-replyable. Do not broaden eligible statuses, change conversation membership, or alter message persistence.
- **Result:** `VERIFIED` locally. Known labels and open-only reply gating use one normalized status. The focused policy tests cover whitespace/case variants and confirm unknown values remain non-replyable; the conversation-history browser regression, all 215 unit tests, TypeScript and the production build pass. No membership or message write behavior changed, and no live RLS claim is made.

## Phase 149 — Prepare client follow-ups on open support cases

### BUILD-132 — Add status-gated client follow-up review

- **Before:** clients could read a case and Meridian's update, but had no case-scoped place to prepare a follow-up; terminal cases also needed a clear closed state.
- **Plan:** allow local follow-up preparation only for recognized active statuses, bound and review the message, keep sending disabled and verify open/closed behavior plus no writes in offline browser coverage. Do not create a conversation row, change case status, notify staff or alter SQL.
- **Result:** `VERIFIED` locally. Open cases have a bounded local review; resolved, closed, cancelled and unknown states show the closed-form message. All 215 unit tests, TypeScript, the production build and the focused browser regression pass. Browser coverage confirms the open review, terminal-case gate and no write requests. Sending, conversation history, routing and notification delivery remain unavailable.

## Phase 148 — Preserve project context in support preparation

### FIXLOG-004 — Keep the originating project visible on draft review

- **Before:** `/portal/support/new?project=…` verified and displayed a project name while drafting, but the review step dropped that context.
- **Plan:** preserve the verified project title on the unsent support review, label it as draft context rather than a saved link, and add browser coverage. Do not create a support case or send data.
- **Result:** `VERIFIED`. The production build and TypeScript check passed. The focused browser test confirmed the verified project title remains visible on the unsent review and no support case write occurs. The field is informational draft context; no durable association or submission is implied.

## Phase 147 — Gate support reply preparation by case status

### BUILD-131 — Add internal next action and close preparation on terminal cases

- **Before:** Admin support response preparation was available regardless of the recorded case status and contained a client reply plus note, but no distinct internal next action.
- **Plan:** allow local preparation only for active support states, fail closed for terminal/unrecognized states, and require a bounded internal next action distinct from the client-facing reply and internal note. Add policy and browser coverage for active/closed cases and no writes. Do not call generic workflow writes or dispatch notifications.
- **Result:** `VERIFIED` locally. Active support preparation requires a client update and internal next action; closed/unrecognized status blocks the form. The policy test covers allowed/blocked states, and the focused browser regression confirms reply/action separation, private-note omission, closed-case gating and no writes. All 214 unit tests, TypeScript, production build and focused browser test pass. Persistence, assignment, audit and delivery remain disconnected.

## Phase 146 — Add permission-separated recruitment review

### BUILD-130 — Review hiring openings and safely scoped applicant fields

- **Before:** recruitment tables existed in the recovered schema and generic HR API, but no Admin recruitment register or opening detail was present. The generic API selects all columns, including applicant contact, notes and resume references.
- **Plan:** add bounded opening list/detail reads under `hr.view`; expose only applicant name/email/stage under `hr.manage`, scoped to the exact opening ID. Omit phone, resume and notes; provide no publish, stage or hiring-decision controls. Validate opening/applicant records and add offline access/privacy coverage; do not invoke generic writes or change SQL.
- **Result:** `VERIFIED` locally. Recruitment screens use bounded schema-derived projections, separate opening (`hr.view`) and candidate (`hr.manage`) permissions, exact opening scoping and no mutation controls. The policy test validates the opening/candidate projection and omits phone, resume and notes; the focused browser regression verifies candidate isolation, client denial and no writes. All 213 unit tests, TypeScript, production build and focused browser test pass. No candidate decision or opening state changed; hiring lifecycle, deployed RLS and applicant storage enforcement remain open.

## Phase 145 — Add a safe leave register

### BUILD-129 — Review leave dates without exposing HR reasons or changing decisions

- **Before:** HR access had no dedicated leave register. Project Team checked minimal current-day approved leave, while the generic HR route returned `select *` and was not an acceptable presentation contract.
- **Plan:** add bounded `/admin/hr/leave` list/detail reads using only recovered leave columns, validate IDs and date order, omit reason/approver, resolve display names only with separate `staff.view`, and expose no approve/cancel action. Add projection and offline browser coverage for privacy and client denial; do not call the generic write route or alter SQL.
- **Result:** `VERIFIED` locally. Leave list/detail screens use a safe projection and reject mismatched detail IDs; visibility requires `hr.view`, and names resolve only if `staff.view` also allows it. The new policy test rejects malformed dates and confirms private reason/approver omission; the focused browser test verifies display, client denial and no writes. All 212 unit tests, TypeScript, production build and focused browser test pass. No leave status or project assignment changed; live RLS and workflow acceptance remain open.

## Phase 144 — Add local employee review preparation

### BUILD-128 — Prepare performance discussion topics without recording HR evidence

- **Before:** employee lifecycle checklists named a performance review owner/date, but the employee detail had no dedicated review discussion plan.
- **Plan:** add a local employee-only form for review period, planned discussion date, highlights, growth goals, support needs and next-review date. Validate required fields and date order, provide a review/edit step, and keep saving disabled. Confirm contractor engagement details do not receive the employee performance form. Add offline browser coverage; no SQL or HR write.
- **Result:** `VERIFIED` locally. The review plan appears on employee detail only, stays in component memory, has no rating field and cannot be saved or shared. The focused lifecycle browser case confirms required review details, disabled save, edit retention, contractor separation and no mutation request. All 211 unit tests, TypeScript and production build pass. No HR record or access state changed; saved review evidence and HR acceptance remain open.

## Phase 143 — Link HR records to the training register

### FIXLOG-003 — Use the focused training workspace from employee details

- **Before:** employee details linked to the general Resource Center even after the dedicated training register was added.
- **Plan:** change the HR detail link to the permission-gated training register and add a focused browser assertion. Preserve resource audience checks and avoid implying person-specific assignments or completion.
- **Result:** `VERIFIED` locally. Employee detail now opens `/admin/training`; the focused HR browser regression asserts the route and passes alongside the training-register regression. The 211 unit tests, TypeScript and production build pass. No HR data or acknowledgement state is changed.

## Phase 142 — Add a dedicated training register

### BUILD-127 — Separate training resources from the general knowledge list

- **Before:** training resources appeared only in the mixed Resource Center, while employee details linked to that full list. There was no focused view to inspect current training versions and acknowledgement requirements.
- **Plan:** add `/admin/training`, filter the bounded resource query by `resource_type=training` before pagination, preserve the existing resource audience/current-engagement guard, and show current version/acknowledgement requirement without claiming assignment or completion. Add offline coverage for staff/client separation and no-write posture. Do not alter SQL or invoke acknowledgement writes.
- **Result:** `VERIFIED` locally. Training items now have a dedicated Admin route and navigation from HR, resources and the internal shell. The register applies its training type filter before pagination and reuses `resources.view`, audience/department filtering and current contractor engagement checks. Its records open the existing permission-checked resource detail route. The focused browser regression verifies filtering, staff/client access separation, acknowledgement context and no completion claim. All 211 unit tests, TypeScript, production build and the focused browser case pass. No SQL, acknowledgement write or provider operation was performed. Training assignments, durable completion evidence and deployed audience enforcement remain open.

## Phase 141 — Reconcile the Portal structure notes with the Paystack panel

### FIXLOG-002 — Record the four current payment readiness gates

- **Before:** `docs/PORTAL_STRUCTURE.md` still described Admin Payments as a basic collection of provider readiness flags, which no longer matched the four-step checklist on the route.
- **Plan:** update the structural evidence to name the server checkout, signed/deduplicated webhook, atomic settlement/receipt, and sandbox/staging gates, while retaining the distinction between credential presence and acceptance.
- **Result:** `VERIFIED` by source/document comparison. The portal structure note matches `/admin/payments` and the Paystack checklist; no code, secret, SQL or provider operation changed.

## Phase 140 — Show the Paystack acceptance gates in Admin

### BUILD-126 — Separate secret presence from payment readiness

- **Before:** the Admin payment page listed provider readiness flags, but did not explain the acceptance work needed to safely enable checkout. A configured server key could be mistaken for a working integration.
- **Plan:** show four ordered gates for server-authorized checkout, signed/idempotent webhook intake, exact atomic settlement with one receipt, and sandbox/staging acceptance. Drive each status from implemented-code/acceptance flags, keep key value hidden, and retain disabled checkout. Add offline browser coverage; do not contact Paystack or alter SQL.
- **Result:** `VERIFIED` locally. Admin Payments explains the server contract at each gate and shows all four as not verified; credential presence remains separate. The offline browser case covers the gate list, missing credential state, recorded payment view, no exposed provider references, no writes and Client denial. Unit/type/build and focused browser checks pass. No payment or provider call occurred. Webhook route, durable attempt, transaction/idempotency, settlement/receipt/refund behavior and sandbox evidence remain open.

## Phase 139 — Limit project change responses to open requests

### BUILD-125 — Keep closed change requests out of response preparation

- **Before:** the Admin page listed all client change requests and passed each one into response preparation. Approved, declined or implemented requests could still be selected for a new response plan.
- **Plan:** permit local response preparation only for workflow states `submitted`, `under_review` and `needs_information`. Keep terminal requests visible in history, but exclude them from the response selector. Add policy and browser coverage; do not create a status transition or write API.
- **Result:** `VERIFIED` locally. The shared status filter admits only the three open states and fails closed on unknown/missing values; the Admin historical list still displays terminal records. Unit/type/build and a focused offline browser regression pass, including a fixture where an approved request is visible but not selectable. No database or client request state changed. Durable decision, audit, price/timeline review and client notification remain open.

## Phase 138 — Reconcile stale database remediation items

### FIXLOG-001 — Retire unsafe grant and role-promotion instructions

- **Before:** the legacy open-item table directed operators to execute the broad `0000_restore_standard_grants.sql` candidate and set an owner profile to the older `founder` role. The migration review documents that the grant candidate exposes all public tables, routines and sequences to `anon`, and the approved role amendment uses `super_admin`.
- **Plan:** keep the historical IDs for traceability, mark the unsafe actions as superseded, and replace the open list with current evidence requirements. Do not execute SQL, alter roles or claim new live verification.
- **Result:** `VERIFIED` by repository review. `OPEN-003b` and `OPEN-003c` are marked `STALE—DO NOT RUN`; the remaining items call for current staged evidence before schema changes. Cross-checks against `supabase/MIGRATION_REVIEW.md` and `docs/V9_RECONCILIATION.md` agree. No database or account was changed.

## Phase 137 — Prepare proposal change responses without reissuing terms

### BUILD-124 — Separate verified client request, response and next action

- **Before:** an issued proposal in `changes_requested` status remained read-only, but Admin had no structured response preparation. The Admin route does not load the client response note, so silently inventing or reusing it would risk preparing against missing facts.
- **Plan:** add a `crm.manage`-gated local response plan only for issued proposals marked `changes_requested`. Require a verified request summary and keep proposed scope, client-facing response, internal rationale and next action separate. State that client response history is not loaded; do not change/reissue the proposal or send notifications. Add policy and offline browser coverage, without SQL changes.
- **Result:** `VERIFIED` locally. The Admin detail exposes response preparation only for a managed issued proposal with a recorded requested-changes status and explicitly calls out the missing client note. Input bounds and local review are tested; no write request is sent. Unit/type/build and focused browser checks pass. No SQL or client response record changed. Durable response history, immutable proposal revision, pricing/schedule approval, client notification and reissue remain open.

## Phase 136 — Prepare agreement revisions without replacing issued terms

### BUILD-123 — Keep revision intent separate from the current version

- **Before:** agreement details showed recorded versions and client responses, but the revision control was disabled with no way to prepare a reasoned change. Editing a prior issued document would risk confusing old client acceptance with proposed terms.
- **Plan:** add a local revision preparation to issued agreement detail for agreement managers. Capture a different proposed version label, client-facing change summary, reason, and separate internal context. Preserve the existing agreement record and keep document upload, issue, client notification and acceptance disabled. Add unit and offline browser coverage; do not alter SQL or provider behavior.
- **Result:** `VERIFIED` locally. Revision preparation is shown only to managers for issued agreements and validates bounded, separated fields. Review explicitly confirms no document upload, version issue or client notification occurred; editing preserves the preparation in page memory. The pure policy, full unit suite (208), TypeScript, production build and focused offline browser check pass. No database, legal publication, document or provider operation occurred. Durable version snapshots, audit, counsel review, client response and reissue remain open.

## Phase 135 — Add public consultation request preparation

### BUILD-122 — Let guests review preferred call details

- **Before:** public service pages linked “Book a Consultation” to the general contact form. Consultation time/date preparation existed only behind the client Portal; a guest could not review contact and preferred call details together.
- **Plan:** add public `/consultation` with validated guest name/email and existing date/time-zone/topic checks, connect service/contact navigation, and add canonical/sitemap coverage. State that time is a preference, not a reservation or confirmation; keep send disabled until availability and the booking transaction exist. Add unit/offline browser tests and docs; no SQL/provider calls.
- **Result:** `VERIFIED` locally. Public `/consultation` accepts guest contact details and uses the existing shared preferred-date/time-zone/topic validation. The Services consultation CTA now lands on the request preparation page. The request remains local, no availability is checked, no slot is reserved and Send stays disabled. The focused offline browser check verifies normalized guest email, no writes, canonical metadata, sitemap inclusion and CTA destination. All 206 unit tests, TypeScript, production build and the focused browser check pass. No SQL, provider or calendar action occurred; public availability, durable request delivery and booking confirmation remain open.

## Phase 134 — Triage legal review items locally

### BUILD-121 — Separate business-detail gaps from counsel review readiness

- **Before:** Admin legal review displayed Terms/Privacy checklists as static text. Reviewers could not distinguish missing Meridian facts from areas ready for counsel, and there was no structured review summary.
- **Plan:** add local checklist states limited to not reviewed, Meridian details needed and ready for qualified counsel. Include the indemnity/liability checkpoint, validate every checklist item, and keep all labels explicitly short of legal approval, publication or consent. Add pure and offline browser coverage; no SQL or legal text edits.
- **Result:** `VERIFIED` locally. The `settings.manage`-gated page now classifies each Terms/Privacy checklist item as not reviewed, Meridian details needed or ready for qualified counsel; there is no legal-approval state. The indemnity/liability checkpoint appears in the summary. The focused offline browser test confirms checklist edits remain local, approve/publish is disabled, no writes occur and a client is redirected away. All 204 unit tests, TypeScript, production build and the focused browser check pass. No SQL or production legal content/acceptance records changed. Qualified legal approval, publication and exact-version consent remain open.

## Phase 133 — Distinguish full and partial refund preparation

### BUILD-120 — Validate refund request type against exact payment amount

- **Before:** the client refund draft accepted any positive request up to the recorded payment amount, leaving full versus partial intent implicit and allowing an amount equal to the whole payment to be called partial.
- **Plan:** add an explicit full/partial request type. Require full amount equality and partial amount strict inequality using existing decimal-unit comparison. Show the exact recorded amount for full review, preserve the current authorization/payment scope, and keep submit/provider/eligibility checks disabled. Add unit and offline browser coverage; no SQL or provider activity.
- **Result:** `VERIFIED` locally. Refund preparation now distinguishes full and partial requests and compares amounts with exact decimal units: full must equal the recorded payment, while partial must be strictly lower. The browser preloads the recorded amount for a full request and keeps remaining refundable balance explicitly unverified. The focused Client browser test covers overpayment rejection, partial review, full review, disabled submission, authorized invoice scoping and no writes. All 202 unit tests, TypeScript, production build and the focused browser test pass. No SQL, live database or provider operation occurred; refund eligibility, previous refunds and remaining balance are still unverified.

## Phase 132 — Separate referral approval metadata

### BUILD-119 — Validate version, approver route and effective date independently

- **Before:** the local referral draft grouped terms version, approver and effective date in one narrative. It could not validate version syntax or a real calendar date, and the UI did not state that the preparer must not approve their own terms.
- **Plan:** keep the eight business-rule narratives and collect version, proposed effective date and approval route in separate fields. Validate each format and require a separate authorized reviewer in the reviewed summary. Keep save, publish, codes, attribution, commission and payouts unavailable. Add policy/browser coverage; no SQL/provider changes.
- **Result:** `VERIFIED` locally. The referral terms page now has eight business-rule narratives plus independent version, approval-route and effective-date inputs. The version syntax and exact calendar date are validated; the reviewed terms summarize the separate-reviewer requirement and self-approval restriction. The focused offline browser check confirms all fields remain local, activation stays disabled, a client cannot access the form and no writes occur. All 202 unit tests, TypeScript, production build and the focused browser check pass. No SQL, live database, provider or payout operation occurred. Durable approval, terms persistence, attribution, commission calculation and payouts remain open.

## Phase 131 — Prepare reconciliation investigations locally

### BUILD-118 — Add finance-gated event investigation preparation

- **Before:** the reconciliation register showed recorded statuses and dates only. Finance users had no structured local way to record an investigation area or next action, while the schema projection deliberately omitted unverified amount comparisons and provider event details.
- **Plan:** add `finance.manage`-gated preparation for one current bounded reconciliation record, validating its ID and capturing a rationale/next step for five investigation areas. Keep all state local; do not claim an event was verified, a payment settled, or a record resolved. Add unit and offline browser coverage and update docs. No SQL or provider calls.
- **Result:** `VERIFIED` locally. `/admin/reconciliation` exposes the planner only with `finance.manage` and only against the current bounded page; fields remain local and do not claim to verify or resolve a transaction. Policy rejects foreign record IDs, duplicate IDs, unsupported settlement-like actions and incomplete text. The focused offline browser check confirms provider event details, notes, actor and amount payload are omitted, the client cannot see the planner, save is disabled and no writes occur. All 202 unit tests, TypeScript, production build and the focused browser test pass. No SQL, live database or provider operation occurred. Durable investigation, settlement and reconciliation remain open.

## Phase 130 — Prepare project change responses locally

### BUILD-117 — Separate client explanation, internal rationale and next action

- **Before:** the Admin project Changes tab only displayed bounded requests and any prior client response. Managers had no structured preparation space for explaining a request and identifying the next step. Direct approval, changed scope/cost/timing or client notification would exceed the approved local-only preparation boundary.
- **Plan:** offer response preparation against only the current verified project request page; validate request membership and bounded response fields; separate client and internal text; keep save/send and all delivery/financial decisions disabled. Add pure and offline browser coverage and update blueprint/structure docs. Do not change SQL or call providers.
- **Result:** `VERIFIED` locally. `/admin/projects/[id]?tab=changes` prepares only against the current verified page and stores nothing; the review keeps the client explanation distinct from internal rationale and next action. Policy checks reject foreign request IDs, malformed decisions, incomplete text and duplicate request inputs. The focused offline browser test confirms request-internal notes and cost fields are omitted, save/send is disabled and no writes occur. All 200 unit tests, TypeScript, production build and the focused browser test pass. No SQL, live database, provider or project mutation occurred. Durable decision and communication workflow remains open.

## Phase 129 — Prepare a PM cover decision safely

### BUILD-116 — Review only the project's recorded PM references

- **Before:** the project Team tab shows current PM references and a limited approved-leave check, but has no local review step for primary/backup cover. Adding arbitrary profiles would risk implying assignment eligibility from a name alone.
- **Plan:** add `projects.manage`-gated preparation using only the existing primary/backup PM references, require a distinct primary and backup when both are selected plus a coverage rationale, and label employment/engagement/scope/availability checks as outstanding. No profile search, assignment, SQL or project write.
- **Result:** `VERIFIED` locally. The Team tab offers `projects.manage` users a review limited to the current PM references; policy rejects unknown, duplicate and same-person primary/backup selections and requires a rationale. The focused browser test confirms the review stays local, save is disabled and no write request occurs. All 198 unit tests, typecheck and production build pass. No profile search, assignment, HR detail or database state was added or changed; new assignments and authoritative availability remain unverified.

## Phase 128 — Prepare reusable project delivery templates

### BUILD-115 — Structure milestone, task and team outlines before persistence

- **Before:** project workspaces display existing milestones and tasks and can prepare a single task locally, but no project delivery template preparation route was present. Template versioning/copy semantics and persistence schema are not reconciled.
- **Plan:** add a `projects.manage`-gated local template outline for service/outcome, milestone sequence, starter tasks, team-role coverage, client visibility and version rationale. Validate line counts, lengths and duplicates; leave save/copy unavailable. Add focused policy and browser coverage; do not modify SQL or active projects.
- **Result:** `VERIFIED` locally. `/admin/projects/templates` is gated by `projects.manage`, links from Admin Projects/navigation, and validates template name/service/outcome, bounded unique milestone/task/role lists, client visibility guidance and version rationale. The browser review confirms the draft stays local, save remains disabled and client access is denied. All 195 unit tests, typecheck, production build and the focused browser flow pass. Blueprint and structure-first docs record persistence/versioning/copy rules as open; no active project or database state changed.

## Phase 127 — Reconcile stale blueprint coverage claims

### BUILD-114 — Match the route and delivery status to V9 source

- **Before:** several blueprint rows and route instructions stated that V9 lacked client/admin commercial screens, password/Google/recovery auth, project detail, a test suite and CI even though source contains those routes and workflows.
- **Plan:** inspect the referenced routes, auth actions, package scripts, CI workflow and migration inventory; rewrite only claims contradicted by current source and distinguish local/offline coverage from end-to-end or staging acceptance. No application or database changes.
- **Result:** `VERIFIED` by source inspection. The coverage matrix and route plan now acknowledge existing lifecycle review screens, password/email-link/configured Google sign-in, recovery/invite routes, the project detail workspace, tests and GitHub Actions. They distinguish that source from complete transactional lifecycle, provider configuration acceptance, durable writes, production migration release and staging proof. `git diff --check` passes; no application or database behavior changed.

## Phase 126 — Reconcile incident and recovery coverage

### BUILD-113 — Distinguish local response preparation from operational evidence

- **Before:** the architecture coverage row claimed no incident or backup/recovery implementation was present, but V9 contains `/admin/incidents` and `/admin/recovery` local preparation flows with focused policy and browser coverage.
- **Plan:** update the coverage matrix to record the implemented preparation screens and state the remaining gaps precisely: no durable incident register, responder notification, backup inventory, restore execution or measured recovery evidence. Keep all preparation local-only and make no database changes.
- **Result:** `VERIFIED` by source inspection and focused tests. The coverage row now links the existing screens and accurately records their local-only behavior. Both incident/recovery browser cases and all three recovery policy tests pass. No application behavior or database state changed; durable incident, backup and recovery evidence remains open.

## Phase 125 — Show Paystack readiness without implying payment support

### BUILD-112 — Expose safe provider binding and implementation gaps

- **Before:** `/admin/payments` said payment processing was disconnected but did not distinguish whether the server-side Paystack key was configured from the absent initializer, webhook route, durable settlement and sandbox evidence.
- **Plan:** display only secret-binding presence plus explicit implementation/acceptance states in the finance-gated page. Add a pure presence test and offline browser assertions; never render the credential, call Paystack, enable checkout or write payment records.
- **Result:** `VERIFIED` locally. `/admin/payments` shows only whether `PAYSTACK_SECRET_KEY` is present (the value stays hidden) and separately labels checkout, signed webhook, atomic settlement/receipt and sandbox acceptance as unavailable or unverified. All 193 unit tests, typecheck, `npm run check:env`, production build and the focused Admin payment browser flow pass. Browser coverage confirms the readiness content, private-field omission, client denial and zero writes. No provider call, payment write or SQL change occurred.

## Phase 124 — Expand referral term preparation coverage

### BUILD-111 — Capture each required referral decision separately

- **Before:** the local referral form grouped eligibility with qualification, self-referral with broad abuse controls, refunds with exclusions, and payout/disputes incompletely. The blueprint requires explicit policy for each before activation.
- **Plan:** expand the local-only draft to nine distinct decisions, update policy and offline browser coverage, and keep saving, approval, codes, attribution and activation unavailable. Do not change SQL or invent business terms.
- **Result:** `VERIFIED` locally. The page captures eligibility, settled qualifying event, attribution, self-referral/duplicates, reward/currency, refunds/reversals, payout, disputes/abuse and version/approval/effective date separately. Unit tests (192/192), TypeScript, production build and the focused Admin referral browser flow pass. The browser check confirms all nine draft fields stay local, activation remains disabled and a client is denied. No draft is saved or activated; no SQL or provider call occurred.

## Phase 123 — Stop persisting raw contact IP addresses

### BUILD-110 — Retain transient anti-abuse use without raw inquiry storage

- **Before:** the public contact handler used an IP address transiently for Turnstile and a hashed rate-limit subject, but also wrote the raw address into `inquiries.submitter_ip`. No retained operational use was located in app code; historical rows and retention policy remain unverified.
- **Plan:** centralize the contact insert projection, omit `submitter_ip`, preserve the hashed rate-limit call and explicit null legal-acceptance timestamps, and add a pure test for the exact persisted fields. Do not query or update historical records.
- **Result:** `VERIFIED`. The exact insert projection excludes `submitter_ip`; unit tests (192/192), TypeScript, production build and the focused contact browser flow passed. Turnstile and hashed rate limiting continue to use the address transiently. Historical rows were not inspected or modified.

## Phase 122 — Make notification dispatch claims and configuration visible

### BUILD-109 — Guard provider sends and display binding readiness

- **Before:** the dispatch worker changed a delivery from `pending` to `processing` with a conditional update but did not request or inspect the updated row. A competing worker that lost the condition could continue to send the same email. Admin had no clear view of sender bindings.
- **Plan:** require a returned matching delivery ID before sending; show Admin only whether the Resend key, sender address and dispatch secret are configured; use the existing required `CONTACT_FROM_EMAIL` as fallback when `RESEND_FROM_EMAIL` is absent; never show secret values or imply delivery succeeded. Add policy and offline UI tests without calling Resend or changing queue data.
- **Result:** `VERIFIED` locally. The route uses `RESEND_FROM_EMAIL` or falls back to `CONTACT_FROM_EMAIL`; the environment check does not require a duplicate sender binding. `/admin/notifications` labels the selected binding and still says delivery/retries/idempotency are unverified. Pure tests cover claim ownership and sender-binding selection. All 191 unit tests, TypeScript, `npm run check:env`, production build and all 101 offline browser tests pass. Browser checks confirm Admin notification readiness and no mutation request. The structure and implementation backlogs record the limits and open work. No provider or queue operation occurred. Concurrent staging acceptance, stale-processing recovery, retry policy and provider idempotency remain open.

## Phase 121 — Reconcile the AI architecture status with existing code

### BUILD-108 — Record DeepSeek and escalation boundaries accurately

- **Before:** the architecture coverage table said no provider adapter existed, while later implementation notes described a server-only DeepSeek adapter and policies. That contradicted the checked-in code and obscured the actual gap: the adapter has no inference caller, and the existing human escalation route uses separate persistence writes.
- **Plan:** inspect the provider adapter, usage/context policies, Admin operations page, settings/alerts APIs and escalation route. Update the architecture row to distinguish implemented source from missing user-facing flows and transactional/provider evidence. Do not call a provider or alter database behavior.
- **Result:** `VERIFIED` by source inspection. The blueprint now records the bounded server-only adapter, lack of an inference caller or public/client assistant, local-only usage policy preparation, unverified settings/alerts integration, and non-atomic escalation writes. No provider request or database mutation was made; no claim of live AI acceptance was added.

## Phase 120 — Make legal draft review explicit for administrators

### BUILD-107 — Surface the supplied indemnification text without activating it

- **Before:** the public Terms draft named indemnification as a topic but did not expose the supplied clause or give an internal reviewer a clear checklist. The source document itself identifies the text as a template requiring customization and qualified legal review; jurisdiction, dates and contacts still contain placeholders.
- **Plan:** add a `settings.manage`-gated, read-only Admin legal review page with the exact source indemnification draft, Terms and Privacy review checkpoints, and a visible unapproved status. Keep public copy draft-only, maintain the structure-first backlog, and add an offline browser assertion that no write occurs.
- **Result:** `VERIFIED` locally. `/admin/legal` displays the source clause and outstanding Terms/Privacy checks inside an explicit internal-only, unapproved state. It has no publish or acceptance control. `settings.manage` gates access; Governance navigation and both structure/implementation blueprints record its limited status. All 187 unit tests, TypeScript and production build pass; the full 100-test browser suite passed before this page was added, then the focused legal browser test confirmed the clause is visible with no mutation request. No legal text was approved, published or accepted, and no database write was added.

## Phase 119 — Review invoice and milestone payment amounts safely

### BUILD-106 — Add exact local checkout review with Paystack still unavailable

- **Before:** invoice and milestone payment actions were disabled, so clients had no review step for the amount Meridian had recorded. Checkout, `create_client_payment`, Paystack initialization, signed webhook routing, atomic settlement and deployed provider behavior remain unavailable for verification.
- **Plan:** show a local review using only the authorized invoice balance or recorded milestone amount, preserve exact decimal text and currency, validate the review input, and keep the provider continuation disabled with no request sent. Update finance acceptance notes and add offline policy/browser coverage. Do not change SQL or call Paystack.
- **Result:** `VERIFIED` locally. Client invoice and milestone cards now open an exact-amount review with currency and item context; the continuation remains disabled until secure server initialization, balance checks and signed settlement exist. Pure validation rejects malformed/zero amounts, invalid currencies and unsafe labels. The focused invoice/milestone browser test confirms `999.80 NGN` and `250.00 NGN` review values and no checkout call. All 187 unit tests, TypeScript, the production build and all 100 browser tests pass. No live database, SQL, provider, payment or ledger mutation occurred. Signed webhook persistence/deduplication, atomic settlement, receipts, refunds and reconciliation remain open.

## Phase 118 — Separate enquiry acknowledgement from legal acceptance

### BUILD-105 — Stop recording acceptance of unapproved legal drafts

- **Before:** the contact form asked people to agree to Terms and acknowledge a Privacy Policy that both public pages mark unapproved. The API wrote current timestamps into `terms_accepted_at` and `privacy_accepted_at` without storing an exact document version, and Admin inquiry details labeled these timestamps as accepted.
- **Plan:** make the checkbox an acknowledgement of the draft notice and authorization to respond, gate the API on that distinct field, explicitly leave legacy acceptance fields null for new enquiries, label old timestamps as unversioned legacy data, and identify indemnification as a pending-review topic from the supplied template. Keep the public terms unpublished as final legal language.
- **Result:** `VERIFIED` locally. The form/API now use `draftNoticeAcknowledged`, new enquiry writes explicitly set both legacy acceptance timestamps to null, Admin detail distinguishes old unversioned timestamps, and the public Terms draft calls out indemnification with its unapproved status. All 185 unit tests, production build/TypeScript, and focused contact/Privacy/Terms browser checks pass. The successful contact browser case mocks the API; no live enquiry or database row was created. Exact-version legal acceptance remains unimplemented pending approved documents and a durable legal-version schema. No production records were changed.

## Phase 117 — Make cookie preferences revisable and truthful

### BUILD-104 — Version local preferences and reopen settings from the footer

- **Before:** the banner stored unversioned preferences under a legacy key, accepted settings could not be reopened from the site, storage errors were swallowed, and the copy implied analytics collection despite no analytics provider or script being connected. This local browser setting was not linked to the architecture's exact-version legal acceptance records.
- **Plan:** validate a versioned local preference shape, invalidate older malformed/unversioned choices, add a footer entry point, report storage failures without dismissing the panel, and state plainly that analytics is not active. Preserve the distinction between cookie preference and legal document acceptance.
- **Result:** `VERIFIED` locally. Cookie preferences now use schema version 1 and an updated timestamp, can be reopened from the public footer, retain saved category selection, and remain open with a visible error if local storage fails. The banner says no analytics provider is connected and explains that the preference is not a legal acceptance record. Production build, unit and focused browser checks pass. No analytics script, legal acceptance, privacy document or server-side record was added; exact-version legal consent remains an integration requirement.

## Phase 116 — Preserve referral record evidence integrity

### BUILD-103 — Distinguish missing referral dates from malformed records

- **Before:** Admin referral projections silently truncated long statuses and converted invalid created/paid timestamps to null. Client referral projections exposed date strings without validation. This could make malformed evidence appear as a normal missing date.
- **Plan:** validate status length and required/optional timestamps for both views, fail the affected register closed on malformed values, and retain privacy omissions for amounts and referred-project identity. Add unit coverage; keep referral terms, attribution and payout inactive.
- **Result:** `VERIFIED` locally. Admin and Client referral DTOs now require parseable `created_at`, accept `paid_at` only as null or a parseable timestamp, and reject overlong statuses rather than truncating them. Unknown but bounded Admin statuses remain explicit; Client status labels remain mapped. All 183 unit tests, TypeScript, the production build and both focused Client/Admin referral browser checks pass. No currency or referred-project identity is exposed. No referral status, payout, terms, SQL or provider action changed.

## Phase 115 — Validate permission request review records

### BUILD-102 — Reject malformed governance references and requested dates

- **Before:** permission request records validate the request and requester IDs but pass through current approver and scope IDs as arbitrary strings. Keys, scope type, reason, status, resolution note and requested/resolved dates are also not bounded or validated before the governance detail uses them.
- **Plan:** enforce the permission-key format and known scope types shown by the request UI, validate optional UUID and timestamp fields against the recovered schema, enforce form-consistent text bounds and ensure an optional requested expiry follows its start. Add policy tests while leaving submission, approval, grants and SQL disconnected.
- **Result:** `VERIFIED` locally. Permission request records now validate requester/approver/scope UUIDs, key syntax, supported scope, bounded request/reason/status/resolution text, parseable optional timestamps and chronological requested windows. Malformed records fail closed. All 183 unit tests, the production build, and focused browser coverage for assigned-approver, self-review and no-write behavior pass; `git diff --check` passes. No request, approval, grant, database row or SQL changed; deployed RLS and governance transactions remain open.

## Phase 114 — Suggest the client time zone during call preparation

### BUILD-101 — Pre-fill an editable browser-detected time zone

- **Before:** the call request form required clients to manually type an IANA time-zone identifier. Invalid values were rejected, but users could hit that validation unnecessarily and the form offered no device-based suggestion.
- **Plan:** detect the browser time zone after hydration, prefill only an empty field, keep it editable, and preserve local-only review with no reservation or request write. Verify the detected zone, invalid-zone handling, local review and no-write boundary.
- **Result:** `VERIFIED` locally. Call preparation now suggests `Intl.DateTimeFormat().resolvedOptions().timeZone` after the client mounts and preserves manual editing. TypeScript and production build pass; the focused browser case passes against the fresh build and confirms invalid-zone rejection, editable review and no mutation. The focused account-policy unit tests pass. The first broad browser run used a stale production build and had 87/88 pass; its one failure was the stale call-preparation bundle. The focused final-build rerun passed. No booking was created, no provider was contacted and no database/SQL change was made.

## Phase 113 — Prepare scoped organization access requests

### BUILD-100 — Give active organization members a structured review path

- **Before:** the organization detail proves active membership and links shared work, but membership changes and organization edits are unavailable; clients can only prepare a generic support request. No requester-as-admin authority or membership transaction contract is established.
- **Plan:** add a local review form to the active-member organization detail for a proposed member invitation, access removal or organization detail correction. Require a valid target email for membership changes and a reason; explicitly state that no authority is inferred and nothing is saved/sent. Test active-member scope, invalid input and absence of writes.
- **Result:** `VERIFIED` locally. Active-member organization detail now offers three local request types: propose a member invite, propose access removal, or propose organization detail correction. Membership requests require a normalized valid account email; detail requests omit email; all require a bounded reason. The screen states that authority and outcome are unverified, keeps review in page memory and disables sending. All 182 unit tests, TypeScript, production build, the focused organization/support browser case and `git diff --check` pass; the browser test confirms the target email is normalized and no mutation request is sent. No organization or membership was changed, no invite was issued and no SQL/provider call occurred.

## Phase 112 — Validate public-content register projections

### BUILD-099 — Bound team and testimonial review rows

- **Before:** Team and testimonial Admin registers select a small set of fields and bound each page, but pass raw database rows directly to a generic table. IDs, text sizes, publication booleans and timestamps are not validated before rendering.
- **Plan:** add narrow read projections with valid UUIDs, existing authoring length limits, booleans and valid nullable timestamps. Map records before rendering and fail the whole page closed on malformed rows. Add unit tests while preserving no consent, HR, internal notes or writes.
- **Result:** `VERIFIED` locally. Both Admin registers now map only their selected columns through strict DTOs before rendering. Team requires a valid UUID, trimmed 2–100 name, trimmed 2–120 title and boolean publication state. Testimonials require a valid UUID, optional trimmed attribution up to 100 characters, nonblank status up to 80 characters and valid nullable timestamp; consent/internal fields are never projected. Malformed data makes that register unavailable rather than rendering partial unsafe rows. All 179 unit tests, TypeScript, production build, the focused two-register Admin CMS browser case and `git diff --check` pass. No consent, publication, HR data or records were changed.

## Phase 111 — Bound support case projections

### BUILD-098 — Reject malformed links and oversized support text

- **Before:** the Admin support reader limits rows but `supportCaseRecord` passes through unbounded title, status, priority, description and client-message strings. Its optional client, organization and project references are accepted as any string, not validated UUIDs.
- **Plan:** enforce the existing input limits (160-character title, 5,000-character description and 2,000-character client update), bounded nonblank status/priority, and valid nullable UUID relationships. Add projection regression tests and keep support response writes/notifications disconnected.
- **Result:** `VERIFIED` locally. `supportCaseRecord` now trims and bounds required title/status/priority text (160/80/40 characters), caps description/client-facing update at the existing 5,000/2,000-character input limits, and validates nullable client/organization/project IDs as UUIDs. Invalid rows fail closed rather than rendering oversized or malformed values. All 177 unit tests, TypeScript, the production build, the focused Admin support response browser case and `git diff --check` pass. Client/internal response separation remains intact; writes, case transitions, audit and notifications remain disconnected.

## Phase 110 — Validate recovery plan preparation

### BUILD-097 — Reject blank scope and unknown restore checkpoints

- **Before:** the recovery plan uses HTML `required`/length attributes and requires at least one checked item, but whitespace-only service names pass browser validation and the local handler does not bound/deduplicate checkpoint values or validate them against the visible list.
- **Plan:** move approved checkpoint labels into a pure policy, trim and bound service/scope, reject whitespace-only or malformed values and unknown/duplicate checkpoints, and use normalized output in review. Add unit and browser coverage; keep backup evidence and restore execution unverified with the record control disabled.
- **Result:** `VERIFIED` locally. `prepareRecoveryPlan` trims service and scope, enforces 2–120 and 0–240 character bounds, rejects whitespace-only/non-string service, requires at least one checkpoint and fails closed on unknown or duplicate selections. Review uses only normalized validated output. All 176 unit tests, production build, TypeScript, the focused recovery browser test and `git diff --check` pass. Browser coverage confirms whitespace-only text is rejected before checkpoint validation and restore recording remains disabled with no mutation. No backup status, restore evidence, SQL or external operation was verified.

## Phase 109 — Match a signed charge to prepared payment facts

### BUILD-096 — Require exact payment reference, minor-unit amount and currency

- **Before:** the Paystack verifier returns signed provider facts and the delivery classifier covers duplicate identities, but no reusable pure policy compares a signed charge with server-prepared payment-attempt facts. Checkout and the trusted expected-payment source remain disconnected.
- **Plan:** validate a server-prepared reference, positive safe integer minor-unit amount and uppercase currency, then compare all three exactly against an already signature-verified charge. Fail closed with an explicit reason, and test each mismatch plus large exact integer values. Keep it as a policy only: no checkout, invoice query, settlement, SQL or provider integration.
- **Result:** `VERIFIED` locally. `matchPaystackChargeToExpectedPayment` fails closed on invalid prepared facts and requires exact reference, uppercase currency and safe integer minor-unit amount equality with a signature-verified charge. Focused tests cover each mismatch and a value above JavaScript's safe integer limit boundary. All 173 unit tests, TypeScript, the production build and `git diff --check` pass. The expected payment attempt is not connected to a trusted database/checkout source, and the policy does not settle or mutate financial records. No SQL or provider call occurred.

## Phase 108 — Classify repeated signed payment deliveries

### BUILD-095 — Separate exact duplicates from identity conflicts

- **Before:** BUILD-094 verifies an individual Paystack event but did not define how a future persistence layer should distinguish a repeated delivery from transaction/reference collisions. No durable event uniqueness or atomic settlement has been verified.
- **Plan:** add a deterministic pure classifier for an already-verified charge and a snapshot of previously verified charges. Return `new`, `duplicate` only for an exact provider transaction/reference/amount/currency match, or `conflict` for reused provider transaction IDs with changed facts or a reused reference with a different transaction. Cover each outcome offline and explicitly document that a snapshot classifier is not durable/concurrent idempotency. No database or provider operations.
- **Result:** `VERIFIED` locally. `classifyPaystackDelivery` returns `new` when the verified event snapshot has neither identity, `duplicate` only when provider transaction ID, reference, exact minor-unit amount and currency all match, and `conflict` when a transaction ID is reused with changed facts or a reference points to a different transaction. Unit coverage exercises all outcomes and mismatched amount/currency. All 172 unit tests, TypeScript, the production build and `git diff --check` pass. This compares only the supplied snapshot and is not durable, concurrency-safe or a guarantee against a race; webhook routing, unique database constraints and transactional settlement remain deferred. No SQL or provider call occurred.

## Phase 107 — Add a fail-closed Paystack webhook verification boundary

### BUILD-094 — Verify signed raw events before parsing

- **Before:** the reconciliation screen and blueprint name raw-body signature verification and duplicate protection as required, but the repository has no reusable signature/event validation boundary. Provider settlement and durable idempotency remain deferred by the approved structure-first sequence.
- **Plan:** add a Node-only pure validator that verifies Paystack's HMAC-SHA512 over the exact raw request body with constant-time comparison before JSON parsing; validate only successful `charge.success` events with safe integer minor units, currency, transaction ID and reference. Unit-test valid signatures, altered bodies, missing configuration, malformed signatures and invalid signed payloads. Do not add a webhook route, settlement write, schema change or provider call.
- **Result:** `VERIFIED` locally. `lib/paystack-webhook-policy.ts` checks Paystack HMAC-SHA512 on the exact raw body before parsing, uses constant-time digest comparison, and accepts only signed `charge.success` events with success status, safe positive integer minor units, a 3-letter uppercase currency, positive transaction ID and bounded reference. Three focused cases cover valid data, modified/missing/malformed signatures, absent secret, malformed JSON and invalid signed fields. All 171 unit tests, the production build, TypeScript and `git diff --check` pass. This policy is not wired to a webhook endpoint, does not persist or atomically deduplicate events, settle invoices, issue receipts, process refunds or prove Paystack staging behavior. No SQL or provider call occurred.

## Phase 106 — Prepare governed account invitations

### BUILD-093 — Add least-privilege invitation review without sending

- **Before:** token redemption exists at `/invite/[token]`, but Admin has no invitation preparation screen. Role, relationship, organization membership, department, project assignment and permission grant are separate concepts; an invite UI must not blur them or issue protected `super_admin` access.
- **Plan:** add a `permissions.manage`-gated local invitation preparation with recipient email, intended canonical role, distinct working relationship and internal rationale. Block inviting the current account, keep `super_admin` reserved, state that client membership/department/assignments are separate, and disable sending. Add policy and browser coverage for invalid/self email, role/relationship values, review/edit and absence of writes.
- **Result:** `VERIFIED` locally. `/admin/invitations/new` requires `permissions.manage`, keeps recipient, canonical account role and working relationship distinct, blocks self-invites, reserves `super_admin`, and only reviews/edits the draft in page memory. Sending is disabled. All 168 unit tests, the production build, TypeScript and the focused invitation browser case pass; the browser case confirms permission denial for a staff account and no mutation requests. No invitation email/token, account, employment relationship, membership, assignment, permission grant, SQL or provider call was created or verified.

## Phase 105 — Prepare scoped Admin refund review

### BUILD-092 — Add request detail and local recommendation review

- **Before:** the Admin refund register showed bounded request context but offered no request detail view. Finance management could not prepare a reasoned recommendation in context. The recovered schema does not establish assignment, durable approval, provider processing or requester/reviewer policy.
- **Plan:** add a `finance.view`-gated detail view using only the refund columns already present in the Admin register; add a `finance.manage`-gated local approve/decline recommendation for `pending_approval` rows, requiring an internal rationale. Keep decision recording and Paystack execution disabled, omit actor/provider data, and test direct unauthorized access and no writes.
- **Result:** `VERIFIED` locally. `/admin/refunds/[id]` reads the same bounded safe projection as the register and is protected by `finance.view`; local recommendation preparation additionally requires `finance.manage` and `pending_approval`. The form requires a reason, supports approve/decline recommendations, and keeps recording disabled. The focused browser test confirms detail context, omission of requester/reviewer/provider secrets, no mutation requests, client denial and read-only staff denial when `finance.manage` is absent. All 165 unit tests, production build, TypeScript and the focused browser case pass. No SQL, durable approval, assigned-approver check, refund balance calculation, provider action, audit write or client notification was performed.

## Phase 104 — Prepare scoped client refund requests

### BUILD-091 — Add exact-amount refund request review without mutation

- **Before:** clients could inspect payment and receipt history, and Admin could inspect refund rows. There was no client workspace to prepare a refund request tied to one payment on an invoice the caller is authorized to see. Existing refund execution, eligibility, idempotency and deployed RLS remain unverified.
- **Plan:** add an invoice/payment-scoped Portal route that loads the authorized invoice through the existing reader, requires the selected payment to belong to it, and lets the client review an exact positive request amount bounded by the recorded payment and a reason. Keep submission disabled, label this as local preparation, and test foreign/missing payment references, exact decimal limits, read failures and absence of writes.
- **Result:** `VERIFIED` locally. The invoice history now links to `/portal/payments/refund-request` with the source invoice and payment IDs. The route uses the existing authorized invoice reader and returns not-found when that payment is not in the invoice projection. Amount validation uses exact decimal string/BigInt comparison, enforces positive amount ≤ recorded payment, and requires a bounded reason. The client can review/edit locally; submission stays disabled and no request is sent. All 165 unit tests, production build, TypeScript and the focused offline browser test pass; the browser case confirms scoped context, exact amount rejection, edit/review and no writes. No SQL, RLS, eligibility, provider refund or durable request operation was run.

## Phase 103 — Specify payment and referral acceptance contracts

### BUILD-090 — Define Paystack, idempotency and referral gates

- **Before:** the blueprint listed Paystack initialization, webhook settlement, refunds and referral attribution as open items, but did not collect the end-to-end acceptance contract in one place. This risked treating the existing payment/referral screens or recorded statuses as proof of provider processing.
- **Plan:** document server-authoritative checkout, raw-body signature validation, durable duplicate handling, exact settlement, atomic receipt creation, separate refund/reconciliation evidence, approved referral terms and attribution, and sandbox/staging acceptance cases. Keep current checkout disabled and referral programme inactive; do not add speculative SQL, credentials or provider mutations.
- **Result:** `VERIFIED` as a documentation contract in `docs/IMPLEMENTATION_BLUEPRINT.md`. Reviewed the route/schema mapping and existing disabled/inactive UI; `git diff --check` passes. The focused offline payment register, referral terms and invoice history browser cases pass (3/3). This does not connect Paystack, create referral codes, alter SQL, verify live RLS, settle/refund a payment or prove provider acceptance.

## Phase 102 — Verify scoped project change request preparation

### BUILD-089 — Give impact controls explicit accessible names

- **Before:** the new project change request preparation flow had only unit/build coverage. Its three impact selects were nested in visible labels, but the browser test could not reliably locate the Scope control by its accessible name. The first full browser run passed 94 of 95 tests and exposed this issue.
- **Plan:** give each impact select an explicit accessible name and add a browser regression for drafting, reviewing and editing a scoped request while ensuring submit remains disabled and no write request is sent.
- **Result:** `VERIFIED` locally. `npm run build` and the focused Playwright browser test pass; the test confirms Scope, Cost and Timing can be set and reviewed, edit returns to the draft, submission remains disabled, and no POST/PUT/PATCH/DELETE request occurs. The first full browser run had one failure before the accessibility fix; the other 94 cases passed. `git diff --check` passed. TypeScript is being rechecked after the change. No SQL, live RLS, durable submission or provider operation was performed.

## Phase 101 — Show scoped PM leave evidence

### BUILD-088 — Gate and bound project PM leave checks

- **Before:** project team detail showed primary/backup PM names but no coverage evidence. The `leave_records` schema has profile/date/status fields; absence of leave is not a complete availability signal and leave reasons are HR-private.
- **Plan:** in the project Team tab, check only approved leave overlapping the current UTC date for the assigned primary/backup PMs, and only after `hr.view` authorization. Omit leave reason/type/approver, cap query rows, distinguish unavailable from no matching record, and explicitly state that no leave does not confirm availability. Add fail-closed policy tests.
- **Result:** `VERIFIED` locally. The Team tab checks only assigned primary/backup PMs, requires `hr.view`, reads a bounded projection without leave reason/type/approver, rejects foreign or malformed leave rows, and distinguishes unknown, unassigned, approved leave and no matching leave. It explicitly says no matching leave does not confirm availability. All 162 unit tests and the production build (including Next's TypeScript stage) pass. No browser-specific project fixture, live HR/project RLS or availability-calendar check was run. Workload, future coverage and live access evidence remain open.

## Phase 100 — Review project change requests safely

### BUILD-087 — Add a bounded Admin change request register

- **Before:** Clients can prepare local change-request drafts, but the Admin project workspace had no request review section. The generic request/status write paths lack verified transaction and deployed RLS evidence; raw cost values may not be safely represented.
- **Plan:** add a bounded per-project register using the recovered change request table. Validate project ownership on every result, show client-provided request/reason and any recorded client-facing response, omit internal notes/actors/cost values, and disable review decisions or project changes. Add projection tests and update the architecture backlog.
- **Result:** `VERIFIED` locally. The Changes tab reads at most 25 project-matched requests plus a lookahead, validates each returned project ID, distinguishes unavailable from empty, shows client-facing request/reason and recorded response, and omits internal notes, actor IDs and cost values. No approval, decline, pricing, schedule or notification mutation is present. All 160 unit tests and the production build (including Next's TypeScript stage) pass. No browser-specific route test, SQL change or live project/RLS test was run. Live project RLS, scope/cost/timeline normalization and transactional decisions remain open.

## Phase 99 — Prepare scoped client change requests

### BUILD-086 — Review change impacts without implying approval

- **Before:** the Portal project detail had delivery review and support links but no project change-request route. The existing API insert accepts only title, description and reason even though the recovered model also contains scope, cost and timeline impacts; transactional approval, idempotency and live RLS are unverified.
- **Plan:** add a project-scoped Portal preparation route using the existing ownership-checked project reader. Collect the requested change, reason and client-reported scope/cost/timing assessment; validate and review the draft in memory. Keep submission disabled, preserve the current API behavior, and add policy tests plus architecture/backlog documentation.
- **Result:** `VERIFIED` locally. The new route validates the project through `getPortalProject`; the local form reviews bounded text and explicit impact responses but sends no request. The Admin or Client record is not created or approved. All 158 unit tests, the production build (including Next's TypeScript stage), a standalone TypeScript check and `git diff --check` pass. Phase 102 adds a focused offline browser regression; no SQL change, live database check or external operation was performed. Database/RLS, transaction/idempotency, impact semantics and durable client-visible workflow remain open.

## Phase 98 — Add a read-only payment reconciliation register

### BUILD-085 — Review recorded reconciliation events without implying settlement

- **Before:** the recovered schema includes `payment_reconciliation_events`, but Admin had no dedicated register. Provider event IDs, notes, amount-comparison precision, RLS and resolution semantics are not verified; Paystack settlement and idempotent webhook behavior remain open.
- **Plan:** add a `finance.view`-gated, bounded read-only register using only event ID, optional payment ID, recorded status and dates. Omit provider-event IDs, notes, actors and amount comparisons; show errors distinctly from empty; add projection tests and Finance navigation. Keep resolution and settlement disconnected.
- **Result:** `VERIFIED` locally. `/admin/reconciliation` reads at most 25 records plus a lookahead from the recovered table and validates IDs/dates before display. The projection omits notes, actor/provider-event identities and both amounts; the page provides no mutation controls and says recorded status is not proof of webhook or settlement verification. The complete 156-unit-test suite and production build pass; a standalone TypeScript check passes after the build. No browser-specific route test, SQL change, live database verification or provider operation was performed. Deployed RLS, exact amount transport, signed Paystack verification, duplicate-event protection, atomic resolution/settlement and staging acceptance remain open.

## Phase 97 — Prepare referral program terms without activating a guessed policy

### BUILD-084 — Make missing referral decisions explicit

- **Before:** the Client Portal displayed historical commission records but did not clearly state that sharing is inactive. The architecture does not define eligibility, attribution, reward/currency, payout, exclusions or participant terms.
- **Plan:** add a `finance.manage`-gated, local-only Admin preparation screen that requires all six business decisions; add Client inactive-state messaging; verify local review, disabled activation, client access denial and zero writes.
- **Result:** `VERIFIED` locally. `/admin/referrals/program` is gated by `finance.manage` and collects six required business decisions in browser memory only. Its review state clearly says terms are not saved, approved or activated, and the activation button is disabled. The Client Portal now labels referral sharing inactive while preserving the own-record view. All 154 unit tests, production build and two focused offline browser regressions pass; tests cover no writes and Client denial. No SQL, terms, referral code or commission record changed. Approved program terms, attribution, code generation, calculation, payout and provider acceptance remain open.

## Phase 96 — Add a tax-record register with explicit schema limits

### BUILD-083 — Avoid unsupported currency and rate assumptions

- **Before:** the finance blueprint requires tax-aware records. The recovered `tax_records` schema has tax amounts but no currency column and does not document the rate unit; there was no dedicated Admin register.
- **Plan:** add a bounded `finance.view` register for tax identity, code, jurisdiction, raw rate/status and linked IDs; omit monetary values and avoid formatting the rate as a percent; show read failures separately and test privacy/no writes offline.
- **Result:** `VERIFIED` locally. `/admin/tax` requires `finance.view`, pages bounded tax records, and projects only name/code/jurisdiction/raw safely represented rate/status/dates/linked IDs. Taxable and tax amounts are omitted because currency is absent; raw rates receive no assumed percent unit. The route distinguishes read failure from empty and sends no writes. All 152 unit tests, the production build and focused offline browser regression pass; the browser test verifies amount omission, privacy, failure state, client denial and zero writes. No SQL or tax records changed. Tax rules, calculation, filing, currency source and reporting remain open.

## Phase 95 — Separate expense and adjustment review registers

### BUILD-082 — Make current finance entries reviewable without posting

- **Before:** `/admin/finance` showed the latest bounded expenses and adjustments but no dedicated paginated review surfaces. Finance overview wording could imply Paystack processing merely from configured credentials.
- **Plan:** add schema-backed, `finance.view`-gated bounded registers for expenses and adjustments; omit actor identities, preserve exact decimal safety, distinguish query failure from empty, link the registers from Finance, and keep approval/posting/reversal disconnected.
- **Result:** `VERIFIED` locally. `/admin/expenses` and `/admin/adjustments` use recovered columns, require `finance.view`, page 25 rows plus a sentinel, preserve safe exact amount rendering, and omit submitter/approver IDs. Read failures are distinct from empty pages, and no approve/post/reverse controls or writes are present. The Finance overview links to these and the payment/refund registers and now describes Paystack as unconnected. All 150 unit tests, the production build and focused offline browser regression pass. No SQL or financial records changed; durable submissions, approvals, reversal and reconciliation remain open.

## Phase 94 — Add the Admin refund review register structure

### BUILD-081 — Keep refund evidence separate from refund processing

- **Before:** Admin Finance showed a bounded refund summary but no dedicated refund review route. The recovered schema includes request reason, payment ID, amount/currency, status and approval/processing timestamps. Provider refund and audit guarantees are not verified.
- **Plan:** add a finance-view-gated bounded read register from those columns; omit provider references and internal reviewer IDs; distinguish unavailable from empty; add offline privacy/no-write/pagination coverage and explicit no-processing guidance.
- **Result:** `VERIFIED` locally. `/admin/refunds` requires `finance.view`, pages 25 records plus a sentinel, shows exact amount/currency, reason and recorded timestamps, and omits provider references and reviewer IDs. It distinguishes read failure from empty, explicitly disables approval/provider processing, and sends no writes. All 147 unit tests, the production build and the focused offline browser regression pass; the browser check covers client denial, query failure and data privacy. No SQL, approval, refund or provider transaction occurred. Actual approval audit, settlement and reconciliation remain open.

## Phase 93 — Add the Admin payment register structure

### BUILD-080 — Show payment records without implying settlement

- **Before:** the architecture specifies `/admin/payments`; V9 had a mixed Finance overview but no dedicated payment register. Paystack initialization and settlement behavior are not verified.
- **Plan:** add a finance-view-gated, bounded payment register using recovered columns only; preserve exact amount handling, omit provider references/metadata/failure text, show payment-processing gaps, and test denied access, query failures and zero writes offline.
- **Result:** `VERIFIED` locally. `/admin/payments` requires `finance.view`, bounds reads to 25 rows plus a sentinel, preserves only recovered payment fields, displays exact decimal strings, and omits provider references, metadata and failure text. The page distinguishes unavailable from empty, labels processing and settlement as unverified, and sends no writes. The 145-unit-test suite, production build and focused offline browser regression pass; the browser check covers client denial, privacy projection and query failure. No SQL, provider or payment records changed. Signed webhooks, idempotency, actual settlement, receipts, refunds and reconciliation remain open.

## Phase 92 — Add the Admin referral register structure

### BUILD-079 — Review recorded referral commissions without inventing payout terms

- **Before:** the architecture defines Client referrals and an Admin `/admin/referrals` route. V9 has a safe Client referral record view but no Admin register. The recovered `referral_commissions` columns include an amount but no currency; no referral eligibility, attribution or payout contract was verified.
- **Plan:** add a finance-view-gated, bounded read-only Admin register using only referral ID, referrer ID, status and recorded dates; omit amount and referred-project identity; show unavailable/error distinctly from empty; add a Finance navigation link and offline coverage for paging, privacy and no writes.
- **Result:** `VERIFIED` locally. `/admin/referrals` requires `finance.view`, reads a bounded projection of referral IDs/referrer IDs/status/dates, and renders a distinct unavailable state on read/shape failures. The Finance navigation links to the register; offline checks cover page bounds, omission of unverified amount/project fields, pagination, failure state and zero writes. Unit tests and the final production build pass. No SQL, live database, referral policy, payout, or Paystack integration changed; currency, eligibility, attribution, idempotency, signed webhooks, refunds, reconciliation and provider acceptance remain open.

## Phase 91 — Keep unverified Paystack checkout unavailable

### BUILD-078 — Disable unverified payment initialization during structure-first work

- **Before:** the invoice button invoked `create_client_payment` and an unavailable `paystack-initialize` Edge Function. Their source, live authorization, idempotency, signed webhook settlement, receipt creation and refund/reconciliation behavior have not been verified; the current browser test only returned a mocked 403 before provider checkout.
- **Plan:** remove the unverified client RPC/Edge Function calls from the Portal button, preserve invoice/payment/receipt history, show a clear checkout-unavailable state, and update offline browser coverage to prove clicking sends no payment request. Keep Paystack, settlement, webhook and referral business workflows in the acceptance backlog.
- **Result:** `VERIFIED` locally. The invoice and milestone controls now render disabled, explain why, and make no call to `create_client_payment` or `paystack-initialize`; read-only invoice/payment/receipt displays remain. All 141 unit tests pass, the production build (including TypeScript) passes, and the focused offline payment browser regression passes without a payment RPC/provider request. No live payment, provider transaction, webhook or SQL change occurred. Initialization idempotency, signed settlement, receipt/refund/reconciliation and staging evidence remain open.

## Phase 90 — Reconcile workflow write evidence

### BUILD-077 — Replace stale B03 status-write claims

- **Before:** blueprint B03 said transition extras could override the approved state and that project/commercial/generic resource editors directly set project status. Current source instead validates transition fields, writes the validated state after permitted extras, uses shared record-write policy in those editors, and has existing policy tests for status/actor protection.
- **Plan:** verify current transition/write policy, affected Admin routes and regression tests; mark application-layer controls as addressed while keeping database enforcement and unruled-table/specialized endpoint review open. Correct B03 without asserting live RLS or full workflow completion.
- **Result:** `VERIFIED` against current source and regression coverage. The transition payload puts the validated state after allowlisted context; project, commercial and generic resource edit routes call `parseRecordWrite`; the focused workflow policy suite passes all 15 tests, including state/actor overwrite attempts. `git diff --check` passes. No database policy or live workflow was changed or verified. Direct database writes, tables without workflow rules and specialized endpoint coverage remain open.

## Phase 89 — Prepare enquiry review updates without mutation

### BUILD-076 — Add a local client-update and next-action review

- **Before:** Admin enquiry detail showed existing client/internal review values and a proposal handoff, but had no way to prepare revised client wording, internal explanation, reason or next action. The inquiry transition map is not established, so a status editor could invent unsupported state behavior.
- **Plan:** add a bounded local preparation/review panel for those four fields, keep the recorded status visible and unchanged, make saving disabled, and test that browser review produces no mutation request. Add field validation tests and update the enquiry backlog evidence.
- **Result:** `VERIFIED` locally. Admins with CRM manage access can validate and preview bounded client wording, internal explanation, reason and a required next action. The recorded status stays unchanged and the save control is disabled. All 141 unit tests and 88 browser tests pass, as do the production build, TypeScript and `git diff --check`. Browser coverage confirms no mutation request. No enquiry data, audit event or notification was changed; the status transition map and durable write remain open.

## Phase 88 — Require recorded client review before project completion

### BUILD-075 — Block generic completion transitions

- **Before:** the generic Admin workflow accepted `in_progress → completed`, `ready_for_client_review → completed` and `launched → completed`. The client delivery response is only a local preparation today; no durable approval transaction or evidence has been implemented. Generic Admin status changes could therefore represent completion without client approval.
- **Plan:** remove completion from the generic project transition map and return a clear conflict directing callers to the future dedicated client-review action. Add policy tests for every generic completion path and reconcile blueprint B04. Keep database/RLS and the durable client-review workflow deferred under the approved structure-first sequence.
- **Result:** `VERIFIED` locally. The generic policy rejects project completion from `in_progress`, `ready_for_client_review` and legacy `launched`, while the transition to `ready_for_client_review` remains valid. The focused regression and all 140 unit tests pass; TypeScript and the production build pass. No database or live project record was changed. A dedicated client approval transaction, durable evidence, and deployed RLS enforcement remain open.

## Phase 87 — Reconcile the dependency lockfile finding

### BUILD-074 — Close the stale Next.js installation gap

- **Before:** the implementation blueprint reported that the package manifest pinned Next.js 16.3.8 while the lockfile contained 16.2.10, and described the README install instructions as unsynchronized.
- **Plan:** compare the current manifest and lockfile directly, inspect the README setup directions, and confirm recent CI performs a clean `npm ci --include=optional` install.
- **Result:** `VERIFIED`. Both files pin Next.js 16.3.8, README specifies Node 22/npm 10.9.2 and the optional-dependency clean install, and the latest GitHub Actions run passes `npm ci --include=optional --no-audit --no-fund`. No dependency files needed changing. Keep this closed unless a later manifest update changes the dependency graph.

## Phase 86 — Match HR review context to recorded status

### BUILD-073 — Avoid onboarding review for active records

- **Before:** employee and contractor lifecycle checklists always opened at onboarding/engagement preparation, even when the underlying record status was `active`; unrecognized non-active states also looked like onboarding.
- **Plan:** default only the verified `active` value to active review; leave other states without a chosen stage and require an explicit selection before any checklist can be reviewed. Cover both active and unknown-state behavior offline without writing lifecycle evidence.
- **Result:** `VERIFIED` locally. Production build and TypeScript pass; browser coverage confirms active employees open active review, a pending fixture requires explicit stage selection, and contractors can still prepare closeout checkpoints. The complete unit suite passes all 139 tests. No employment state, access, assignment or HR evidence changed; deployed status semantics and lifecycle transactions remain open.

## Phase 85 — Confirm enquiry receipt accurately

### BUILD-072 — Show the saved enquiry reference without claiming email delivery

- **Before:** after the API returned success for the database insert, the page said the enquiry was “sent” and promised a 24-hour response, although notification email runs separately and can fail without changing the API success response.
- **Plan:** describe the confirmed persisted state as received, remove the unverified response-time promise, display only a validated returned inquiry UUID as its reference, and add an offline browser check for that state.
- **Result:** `VERIFIED` for the UI contract. The production build and TypeScript pass; the focused browser check mocks a successful API response and confirms “received,” the matching reference and one submit request. No live enquiry was inserted, and email delivery/retry remains unverified.

## Phase 84 — Validate public enquiry details before progression

### BUILD-071 — Catch required contact fields at the correct step

- **Before:** the contact wizard advanced on button click without checking its name/email step; the server later rejected missing or invalid contact details. Failed sends discarded the API's user-safe reason and showed only a generic error.
- **Plan:** validate name and email before advancing, preserve the user's current step on errors, surface safe API error text with a fallback, and add offline browser coverage that verifies correction and no premature write.
- **Result:** `VERIFIED` locally. Production build and TypeScript pass; the focused browser check verifies missing name, malformed email, correction, progression to project details and no writes before send. The complete 139-case unit suite passes. No enquiry was submitted, no email was sent and no database/provider behavior was verified; durable delivery recovery and exact legal-version capture remain open.

## Phase 83 — Add internal permission request preparation

### BUILD-070 — Give active internal accounts a safe request path

- **Before:** Admin exposed permission request review and grant records, but an active staff account without `permissions.manage` had no application path to prepare its own request. No transition or approver-routing contract had been verified.
- **Plan:** allow a signed-in active non-client identity to prepare a permission key, proposed scope and reference, optional dates and a reason; validate locally, show a review summary, keep submission disabled, and verify client denial and no writes in the offline browser suite.
- **Result:** `VERIFIED` for local structure only. Production build and focused browser coverage pass; the full unit suite passes all 139 tests. Staff request preparation, client denial, expiry ordering, review summary and disabled submission are covered. No permission request was inserted or routed; catalog lookup, durable request persistence, approver selection, audit, effective access and live RLS remain unverified.

## Phase 82 — Require an explicit permission recommendation

### BUILD-069 — Remove the implicit approval choice

- **Before:** the local permission decision preparation preselected “Approve request”; opening the panel could frame an unreviewed request toward approval. The button still did not save a decision or change access.
- **Plan:** leave both recommendations unselected, require an explicit choice before showing review, and extend the offline browser regression for no default choice, validation, self-approval denial and absence of writes.
- **Result:** `VERIFIED` in the offline browser suite. Approval and decline begin unselected; the review attempt reports the missing choice and remains local. The selected decline can still be reviewed, while the record action remains disabled; no request is sent. This does not implement the protected approval chain, grant issuance or audit transaction.

## Phase 81 — Cache public Blog and Portfolio first pages

### BUILD-068 — Set and enforce shared cache for public listing roots

- **Before:** the page data reads had a 300-second Next cache, but production-server HTML for `/blog` and `/portfolio` still returned `private, no-cache, no-store` because pagination query handling made each route dynamic. The deployment smoke checker only required a cache header to exist.
- **Plan:** apply a shared 300-second response policy only to the exact first-page public listing routes, leave query-string variants and detail/private routes uncached, and make the deployment smoke check assert `s-maxage=300`.
- **Result:** `VERIFIED` locally. The production build passed and the local production server passed all 11 smoke routes. Bare Blog/Portfolio returned `public, s-maxage=300, stale-while-revalidate=60`; `?page=2` remained `private, no-cache, no-store`. The full unit suite passed (139 tests), and focused browser coverage confirms public read-error states remain visible. No staging/CDN, live database, or deployment was tested; cache invalidation and measured Core Web Vitals remain open.

## Phase 80 — Make deployment smoke checks assert route behavior

### BUILD-067 — Fail smoke checks on redirects and incorrect public metadata

- **Before:** `scripts/verify-deployment.mjs` treated every 2xx/3xx response as passing and only printed headers; it did not verify route content, content type, canonical paths or indexability.
- **Plan:** require exact HTTP 200 for each public route, expected content type and marker, canonical host/path and indexable robots metadata for HTML, robots/sitemap content, and a present cache-control header. Keep redirect mode manual so a redirect cannot pass unnoticed. Add mocked failure coverage and run the script on the local production server.
- **Result:** `VERIFIED` for the local smoke contract. All 138 unit tests and three focused smoke-check tests pass; typecheck passes. The local production server passed all 11 public routes. At that phase the local response still reported `private, no-cache, no-store` for Blog and Portfolio and the checker only required header presence; Phase 81 records the verified follow-up. No external deployment was contacted.

## Phase 79 — Verify Admin CMS register boundaries

### BUILD-066 — Cover bounded content lists and private-field omission

- **Before:** the six FAQ, Blog, Services, Portfolio, Team and Testimonials registers had local preparation screens, but no single browser regression proved that their read-only lists rendered with the private fields omitted or that a failed content query stayed visible.
- **Plan:** add offline fixtures for each list, include fixture-only private data, verify the expected record and preparation link for each content area, force a second-page FAQ read error, and assert no mutation requests. Keep public publication and consent evidence separate.
- **Result:** `VERIFIED`, offline coverage only. The six-list regression passes; the Blog/Portfolio/Team/Testimonial/Service/FAQ draft checks and public sitemap failure check pass alongside it. Fixture-only blog bodies, client names, service costs, HR notes, consent references and FAQ notes stay out of rendered lists. No content was saved or published; live RLS, public CMS source mapping, consent, approval and cache behavior remain open.

## Phase 78 — Verify stored SEO review boundaries

### BUILD-065 — Cover SEO metadata and redirect states independently

- **Before:** Admin SEO read-only review displayed metadata and redirect records but had no browser coverage for private-field projection, independent query failures, or its distinction between stored rows and live public routing behavior.
- **Plan:** add offline records for each list and a metadata-only failure on page two. Verify safe fields, explicit unavailable versus empty states, the redirect-execution boundary and no mutation requests.
- **Result:** `VERIFIED`, offline coverage only. The focused browser regression passes for both record lists, omission of fixture-only private fields, separate failed metadata and empty redirect states, and zero writes. Metadata consumption, redirect execution, live query authorization and RLS remain unverified.

## Phase 77 — Verify publication-pending legal routes

### BUILD-064 — Check Privacy and Terms status copy and canonicals

- **Before:** public Privacy and Terms pages intentionally showed draft topic summaries and publication-pending notices, but no route-level browser check protected against accidentally presenting either template as an approved policy or finalized terms.
- **Plan:** exercise both public routes and verify their headings, publication status, explicit draft/unapproved wording, limitation notices and canonical URLs. Do not change legal text or claim legal review.
- **Result:** `VERIFIED`, content-state coverage only. The focused offline browser regression passes for both routes, including canonical URLs and statements that the drafts are not approved/final. Qualified legal review, approved terms/privacy content, versioned consent, retention and legal acceptance remain open.

## Phase 76 — Verify Admin settings value boundary

### BUILD-063 — Check settings list secrecy and read failures

- **Before:** Admin Settings listed setting keys and update times but had no browser regression proving that setting values stayed hidden or that an unavailable later page remained an error instead of empty success.
- **Plan:** add offline settings fixtures with secret sentinel values, verify the read-only page renders only keys and timestamps, force a second-page provider failure, and assert no mutation requests.
- **Result:** `VERIFIED`, offline coverage only. The focused browser regression passes for visible key rows, hidden secret sentinels, the bounded page label, explicit read failure and zero writes. All 135 unit tests and TypeScript pass. The app source was unchanged since its verified production build. No live settings permissions, value storage, audit ownership or RLS behavior is claimed.

## Phase 75 — Verify Admin governance list projections

### BUILD-062 — Cover bounded notification, audit and permission registers

- **Before:** the bounded Admin notification, audit, permission request, catalog and grant lists had no single browser regression proving that their registered records rendered while fixture-only private fields stayed omitted and the pages remained read only.
- **Plan:** extend the offline provider fixtures for list routes and cover all five authenticated Admin pages. Verify the expected safe record appears, private fixture-only sentinels do not render, and the browser sends no mutations. Keep live database and RLS claims separate.
- **Result:** `VERIFIED`, offline coverage only. Production build and TypeScript pass; all 135 unit tests pass; the complete browser suite ran 80 cases with one failure caused by a temporary shared Portal notification fixture addition. After removing that addition, the affected Portal notification regression and new five-page governance-list regression both pass. No live database, grant effectiveness, delivery, audit completeness or RLS behavior is claimed.

## Phase 74 — Bounded public content listings

### BUILD-061 — Paginate Blog and Portfolio and preserve read failures

- **Before:** public Blog and Portfolio fetched every published row in a request; equal sort values had no stable tie-breaker, and query failures rendered as empty lists. Build-time detail slug reads were also unbounded.
- **Plan:** bound listings to 12 visible rows plus one lookahead, add stable ordering and page navigation, surface unavailable states separately from true emptiness, reserve the concept card only on portfolio page one, and cap build-time slug discovery at 5,000.
- **Result:** `VERIFIED`. Production build and TypeScript pass; all 135 unit tests pass; focused offline browser coverage confirms failed Blog/Portfolio reads render explicit unavailable states and preserve the concept card rather than claiming no published client work. Pure policy tests cover malformed pages, bounded windows and first-page concept reservation. No live public data, pagination performance or RLS behavior is claimed.

## Phase 73 — FAQ accordion keyboard and screen-reader semantics

### BUILD-060 — Associate FAQ buttons with controlled answer regions

- **Before:** FAQ questions were clickable buttons without `aria-expanded`, panel associations or headings; collapsed answer text remained in the accessibility tree.
- **Plan:** add heading structure, per-instance unique IDs, expanded state, labelled answer regions, inert/hidden semantics while collapsed, visible keyboard focus, and browser checks for Enter/Space activation and state relationships.
- **Result:** `VERIFIED`. Production build, TypeScript and all 133 unit tests pass; focused browser coverage verifies Enter/Space operation, `aria-expanded`, `aria-controls`, matching labelled answer regions and inert/hidden collapsed state. Full screen-reader and WCAG acceptance remains open.

## Phase 72 — Public FAQ route and internal links

### BUILD-059 — Share the existing FAQ source across homepage and dedicated route

- **Before:** the homepage had nine static questions but no dedicated FAQ route. Footer links went to the home anchor; the route was absent from sitemap/robots metadata.
- **Plan:** extract the existing FAQ copy once, reuse its accessible accordion on `/faq`, add canonical page metadata and navigation links, include the route in sitemap and robots, and verify route/crawl discoverability without SQL.
- **Result:** `VERIFIED`. Production build and TypeScript pass; all 133 unit tests pass; focused browser coverage confirms `/faq` renders the shared questions, has canonical metadata, and appears in the sitemap. The mobile and desktop header/footer use the route. No database or CMS write was added; public FAQ content remains the existing static source.

## Phase 71 — Portfolio evidence and classification

### BUILD-058 — Review concept and delivered work separately

- **Before:** Admin Portfolio exposed only a list. The public reader distinguishes concepts from client work, but there was no preparation path to preview that classification, public client attribution or SEO metadata. Client consent and source evidence were not established.
- **Plan:** add a permission-gated local portfolio review for the fields present in public rendering, require a distinct concept/client-work classification, reject client attribution on concepts, label evidence unverified, and keep persistence/publication disabled.
- **Result:** `VERIFIED`, preparation only. Production build and TypeScript pass; all 133 unit tests pass; focused offline browser coverage confirms concept/client classification, unverified evidence, disabled publication and no mutation requests. No portfolio item or public route changed. Client approval, source evidence, uniqueness, media, versioning, cache and live RLS acceptance remain open.

## Phase 70 — Testimonial consent boundary

### BUILD-057 — Prepare public wording without claiming consent

- **Before:** Admin Testimonials only listed records. No preparation screen expressed the consent gate, and no consent evidence was available to authorize publication.
- **Plan:** add a permission-gated local preview for public attribution, relationship context and quote; reject contact details; display consent as unverified; keep saving and publication disabled; verify no writes.
- **Result:** `VERIFIED`, preparation only. Production build and TypeScript pass; all 131 unit tests pass; focused offline browser coverage confirms consent remains unverified, save/publication are disabled and no mutation requests occur. No testimonial record or public change was made. Durable consent versioning and authorized publication remain open.

## Phase 69 — Blog authoring and SEO preview

### BUILD-056 — Prepare article body, excerpt and canonical route together

- **Before:** Admin Blog exposed only a record list. Existing public article rendering uses `title`, `slug`, `excerpt` and plain-text `content`; no connected authoring or prepublication SEO review was available.
- **Plan:** add a permission-gated local article draft with bounded plain-text validation, canonical path and search snippet preview; keep persistence/publication disabled and verify no browser writes.
- **Result:** `VERIFIED`, preparation only. Production build and TypeScript pass; all 129 unit tests pass; focused offline browser coverage confirms canonical path and snippet preview, disabled save/publication and no mutation requests. No post or public route changed. Uniqueness, publishing, redirects, revisions, cache and live-content acceptance remain open.

## Phase 68 — Public team profile preparation

### BUILD-055 — Keep public profile preparation separate from HR

- **Before:** Admin Team exposed only a list. There was no safe profile preparation path, and the application had no established public-consent evidence that could justify enabling publication.
- **Plan:** add an access-controlled local review limited to display name, professional title and order; explicitly exclude HR context and avoid treating the review as consent; verify save/publication remain disabled and no mutation is sent.
- **Result:** `VERIFIED`, preparation only. Production build and TypeScript pass; all 127 unit tests pass; focused offline browser coverage confirms public-only fields, explicit non-consent wording, disabled save/publication, and no mutation requests. No public or HR record changed. Consent evidence, team-source reconciliation and live access remain open.

## Phase 67 — Service content preparation

### BUILD-054 — Add local service copy and enquiry mapping review

- **Before:** Admin Services only exposed a paginated record list. The public site uses a separate local content source, so changing the service table would not update rendered copy or enquiry choices. There was no service editor, versioned content contract, or publication workflow verified in the checkout.
- **Plan:** add a `content.manage`-gated local draft/review for public service name, safe slug, enquiry label, summary, description and placement state. Keep save and publish unavailable, make the split between the table and public content source explicit, and cover validation plus no-write behavior.
- **Result:** `VERIFIED`, preparation only. Production build and TypeScript pass; all 125 unit tests pass; focused offline browser coverage confirms field validation, review/edit retention, disabled save/publication and zero mutation requests. No service record or public content changed. Service-table mapping, public renderer, enquiry labels, versioned approvals, cache invalidation and live access remain unverified.

## Phase 66 — Bound and validate public sitemap content

### BUILD-053 — Keep published sitemap entries deterministic and URL safe

- **Before:** the sitemap read all published blog/portfolio rows without a result limit, accepted arbitrary slug values and passed malformed timestamps into sitemap output. Static pages also received a fresh build-time `lastModified` without evidence.
- **Plan:** bound published reads, validate/deduplicate slug paths and dates, omit unsupported timestamps, keep static routes available when a content query fails, and add focused policy tests.
- **Result:** `VERIFIED`. Production build and TypeScript pass; all 123 unit tests pass; focused route-level browser coverage confirms canonical static sitemap entries remain available when both published-content reads fail. Pure-policy tests verify a 5,000-row bound, lowercase URL-safe slugs, stable deduplication, newest valid content dates and omission of invalid dates. Static pages and service routes no longer receive a fabricated current `lastModified`. Live published-content behavior and database policy are not asserted.

---

## Phase 65 — Preserve exact values and read states in Admin invoices

### BUILD-052 — Eliminate float conversion and empty-on-error invoice reads

- **Before:** Admin invoice list/detail pages converted amount fields through `Number`; invoice list errors became an empty list, invoice detail errors became 404, and payment/receipt failures became false empty histories.
- **Plan:** return explicit bounded invoice read outcomes, preserve exact decimal strings with the Finance formatter, and display child payment/receipt query errors independently from genuine empty histories. Add browser coverage for exact values and failed reads.
- **Result:** `VERIFIED`. Production build and TypeScript pass, all 121 unit tests pass, and the focused Admin invoice browser regression passes. The invoice list now shows a read failure instead of an empty list; detail preserves a decimal string above JavaScript's safe integer range; successful empty payment/receipt reads remain distinct from failed child reads; provider metadata stays omitted; and the page sends no writes. Provider settlement, official issuance, live invoice permissions/RLS, exact-value transport for numeric JSON and finance acceptance remain open.

---

## Phase 64 — Make Admin finance reads fail visibly and preserve exact decimals

### BUILD-051 — Replace empty-on-error and floating-point financial display

- **Before:** Admin Finance interpreted failed payment/refund/expense/adjustment reads as empty lists and formatted monetary values via `Number`, which could hide access failures or alter decimal amounts.
- **Plan:** show query failure per section, distinguish unavailable from genuinely empty, preserve valid decimal strings without float conversion, reject fractional numeric payloads as insufficient for exact rendering, and verify the page remains read only.
- **Result:** `VERIFIED`. Production build, TypeScript, 121 unit tests and the complete 59-case offline browser file pass. Browser evidence confirms the Admin Finance page preserves an exact decimal string above JavaScript's safe integer range, rejects a fractional numeric payload as imprecise, shows the failed refund read as unavailable, keeps other sections visible, omits provider references, and sends no writes. No settlement, refund, expense, adjustment or reconciliation was performed. Exact-value transport for numeric JSON, live RLS and finance provider acceptance remain open.

---

## Phase 63 — Verify employee and contractor lifecycle preparation

### BUILD-050 — Cover stage-specific HR review boundaries

- **Before:** employee and contractor detail pages had local onboarding, active-review and exit checklists, but no browser regression proved that their independent lifecycle context stayed safe or that checklist review remained non-persistent.
- **Plan:** prepare an employee active-review checklist and contractor close checklist, verify the distinct checkpoints and retained edits, exclude private payroll/finance fixture fields, and assert no record, access or assignment writes.
- **Result:** `VERIFIED`, preparation only. The focused browser regression passes for both lifecycle record types. Employee and contractor checkpoints remain distinct; edits remain local; record-review controls stay disabled; seeded payroll and finance fields are absent; no mutation requests occur. HR evidence, approvals, lifecycle writes, expiry enforcement, account access and project assignment acceptance remain open.

---

## Phase 62 — Verify read-only Admin record detail boundaries

### BUILD-049 — Cover notification, audit, permission and grant details

- **Before:** four Admin detail routes projected only selected fields in their server loaders, but had no focused browser regression proving that adjacent private fields stayed hidden or that opening a record never mutated it.
- **Plan:** add offline records with deliberately sensitive unselected fields, verify the notification delivery disclaimer, audit privacy boundary, permission catalog meaning and unverified grant state, and assert the browser sends no writes.
- **Result:** `VERIFIED`, review-only. The production build passes and the focused browser test passes for all four record types, omitting each seeded private field and sending no mutation request. No notification delivery, audit access change or grant operation occurred. Live RLS, permission enforcement and durable governance transactions remain open.

---

## Phase 61 — Verify Admin support response preparation

### BUILD-048 — Check client/internal response separation in the browser

- **Before:** support case detail already had a local response review, but there was no browser acceptance proving the client update and internal follow-up remain distinct or that sensitive provider notes are excluded.
- **Plan:** load a scoped offline case, verify internal provider notes are not rendered, prepare separate response text and assert review cannot send or change the status.
- **Result:** `VERIFIED`, response preparation remains local. The focused browser check passes: private provider notes are omitted, client/internal text stays separate, the unsaved state is explicit, the action remains disabled, and no mutation request occurs. TypeScript and all 119 unit tests pass; the current support implementation has a successful production build. No support update, assignment or notification operation was performed. Workflow transaction and client delivery acceptance remain open.

---

## Phase 60 — Prepare an isolated restore drill without claiming recovery evidence

### BUILD-047 — Add a non-executing backup/recovery plan review

- **Before:** the recovery page listed restore readiness and evidence needs but provided no place to prepare a scoped drill plan. Treating the checklist as proof of backups or initiating a restore would exceed the verified evidence and current structure-first boundary.
- **Plan:** allow a non-sensitive service/scope and planned restore checkpoints, make the isolated non-production target explicit, and keep recording and execution disabled. State that backup coverage and recovery objectives remain unknown. Add a browser regression for planning, validation and absence of writes.
- **Result:** `VERIFIED`, plan only. The focused browser regression confirms empty checkpoint validation, an isolated non-production plan, explicit unknown backup/no-restore status, disabled recording and no mutation requests. The production build, TypeScript check and all 119 unit tests pass. Schedule/coverage, approved RPO/RTO, restore and audit evidence remain open.

---

## Phase 59 — Prepare privacy-request intake without identifiers

### BUILD-046 — Add a no-PII local handling-plan review

- **Before:** the privacy request page listed request types and handling checkpoints but had no interaction for preparing which procedure to follow. Collecting names, account identifiers or request documents before the privacy case schema and retention procedure are verified would be unsafe.
- **Plan:** let the authorized reviewer choose a request type and provisional data area, add a non-identifying next step and select checkpoints to plan. State that selection is not identity verification, request acceptance, legal-deadline calculation, assignment or completion. Keep submission disabled and verify no writes in the browser.
- **Result:** `VERIFIED`, no-identifier planning only. The focused browser test covers a request-type/scope plan, planned checkpoints, the empty-plan validation, retained edits, the explicit unverified state, disabled submission and no mutation requests. The production build, TypeScript check and all 119 unit tests pass. Privacy case persistence, lawful deadlines, retention and notifications remain open.

---

## Phase 58 — Verify FAQ draft preparation in the browser

### BUILD-045 — Cover local FAQ review and disabled publication

- **Before:** the FAQ preparation form had bounded content validation and an explicit local-only review, but no browser regression covered its editing, featured/order preview, or disabled save/publication.
- **Plan:** verify authorized FAQ draft preparation in the offline browser harness, preserve the edit state, and assert no API mutation, record creation or publication.
- **Result:** `VERIFIED`, preparation remains local. The focused browser check passes for the content fields and featured/order preview, edit round-trip, disabled save/publish buttons and absence of mutation requests. The current production implementation builds; TypeScript and all 119 unit tests pass. No content transaction or public change is made; durable authoring, approval and publication remain open.

---

## Phase 57 — Prepare Minor/Major/Critical incident response

### BUILD-044 — Add a structured local incident response review

- **Before:** the incident page showed severity definitions and a generic checklist but no structured response preparation. It could not distinguish an assigned incident lead from a communications owner or capture a recovery check.
- **Plan:** add a local draft with service, summary, detection, impact, containment, separate proposed owners, next update and recovery criteria. Warn against entering personal data or credentials, enforce distinct response owners and keep incident persistence/notification unavailable. Add an offline browser regression.
- **Result:** `VERIFIED`, local preparation only. The focused browser test confirms separate proposed owners, validation of identical owners, visible no-record/no-notification status and a disabled recording action with no mutation request. The production build, TypeScript check and 119 unit tests pass. No incident or responder notification is created; schema, on-call, retention, audit and delivery integration remain open.

---

## Phase 56 — Prepare project updates with private context boundaries

### BUILD-043 — Add separated client and internal update review

- **Before:** project history showed stored updates, but the workspace had no preparation surface for a client-facing message or a private internal explanation. Using one shared text field would make it too easy to confuse delivery notes with client communication.
- **Plan:** add separate bounded client and internal fields, require at least one substantive section, review them under distinct headings, and keep save/send disabled. Add browser coverage asserting both text areas are kept separate and no mutation request occurs.
- **Result:** `VERIFIED`, local review only. The focused browser check confirms both sections remain distinct, an empty update is rejected, the save/send action is disabled, and no mutation request is made. The production build, TypeScript check and 119 unit tests pass. No update is sent, saved, or used to change project state; delivery authorization, audit/outbox and provider acceptance remain open.

---

## Phase 55 — Prepare project tasks with explicit client visibility

### BUILD-042 — Add a milestone-linked task review that cannot save

- **Before:** the project delivery tab listed existing milestones and tasks but had no task preparation surface. Reusing an unverified generic mutation could omit the project/milestone contract, confuse internal and client-facing titles, or accidentally publish a client-visible task.
- **Plan:** permit local preparation only for project managers; require a loaded project milestone, separate internal and client-facing titles, require the client title for client visibility, and keep task creation, assignment, scheduling and sharing disabled. Add an offline browser check for that boundary.
- **Result:** `VERIFIED`, structural review only. The task form appears only with `projects.manage`, requires a milestone read for the current project, and requires a distinct client-facing title before client visibility can be reviewed. Offline browser coverage confirms the internal/client title separation, local review, disabled save and no mutation request. The production build, TypeScript check and 119 unit tests pass. No task was assigned, persisted or shared; database/RLS, assignee scope and availability checks remain open.

---

## Phase 54 — Prepare permission decisions with no self-approval

### BUILD-041 — Add an assigned-approver decision review state

- **Before:** permission request detail exposed request and recorded-review context but offered no reviewable decision preparation. A status-only approval or generic mutation would bypass the approval-chain and grant boundaries, so decision controls were disabled.
- **Plan:** allow only a pending request's current assigned approver, reject requester self-review, require a bounded explanation, and keep the proposed approve/decline decision local with recording disabled. Add offline coverage for both an assigned approver and a self-approval attempt.
- **Result:** `VERIFIED`, structural review only. The exact-request route passes reviewer/requester/approver context into the preparation component. The offline browser test covers an assigned reviewer preparing a decline with a reason, native minimum-length validation, the disabled record action, no write requests, and a requester barred from reviewing their own access. The production build, TypeScript check and 119 unit tests pass. No decision, grant, audit record or access change is sent or claimed; real approval-chain and grant transactions remain open.

---

## Phase 53 — Verify AI policy preparation in the browser

### BUILD-040 — Cover local policy review with an offline browser regression

- **Before:** usage-limit input validation and review had unit coverage, but no browser check proved that an admin could review the form without writing settings or triggering AI. The browser fixture also omitted the distinct client-facing task title required by the project page, leaving one unrelated project review regression failing.
- **Plan:** exercise valid and invalid threshold ordering in the existing offline admin browser harness, assert that no write request occurs and save remains disabled, and correct only the project-task fixture's missing public title.
- **Result:** `VERIFIED`, offline UI and fixture coverage. The production build passes. The first full browser run passed 57 of 58 tests; its only failure was the project review fixture missing the required `client_facing_title`. After correcting the fixture while preserving its separate internal title, both the project review test and new AI policy browser test pass together. No database or provider operation ran; settings persistence, usage/balance sources and live AI acceptance remain open.

---

## Phase 52 — Prepare AI usage policy in Admin

### BUILD-039 — Add local review for proposed usage limits

- **Before:** the usage gate had a typed contract, but Admin had no form for preparing explicit provider currency, user/conversation token limits, balance thresholds or maximum evidence age.
- **Plan:** add accessible bounded inputs and a review state; do not choose numeric defaults or persist settings, balance evidence, or enable AI.
- **Result:** `APPLIED`, local preparation only. Admin can validate/canonicalize a three-letter provider currency, whole-number token/threshold values, warning ≥ critical and positive evidence age, then review the exact proposed limits. The form keeps values in component memory and has a disabled save action; the validator rejects malformed runtime payload shapes as well. Fourteen AI policy cases pass within `npm test` (119 total), TypeScript passes, and `git diff --check` passes. No database or provider request ran; policy persistence, audit, usage reads, owner approval, and actual request gating remain open.

## Phase 51 — Define AI context authorization boundaries

### BUILD-038 — Separate public, client and internal assistant context

- **Before:** the AI workstream documented isolation requirements, but there was no reusable policy contract to reject unpublished public content, foreign client records or internal/HR/finance records before context assembly.
- **Plan:** add a provider-neutral decision function for public, client and internal audiences. Require published public content, explicit client visibility plus every recorded owner/organization/project scope, or internal visibility plus `ai.internal_context` and matching current project/department scope. Exclude HR and finance classifications.
- **Result:** `APPLIED`, policy contract only. Twelve AI policy cases cover audience/scope boundaries and malformed runtime actor/record values within `npm test` (117 total); TypeScript passes and `git diff --check` passes. No context retrieval, database operation or provider request ran. The policy has no API caller; actual source sanitization, current membership evidence, prompt-injection controls and staging isolation acceptance remain open.

## Phase 50 — Define a fail-closed AI usage gate

### BUILD-037 — Require valid limits and fresh balance evidence before an AI request

- **Before:** the provider adapter enforced request size and output caps, but there was no policy contract for manual disable, per-user/per-conversation token limits, exact-currency balance evidence or warning/critical thresholds.
- **Plan:** define a provider-neutral pure gate that requires explicit safe integer limits, current usage, current balance in the configured currency and a request reservation; do not invent provider price or estimate costs from tokens.
- **Result:** `APPLIED`, policy contract only. The gate denies disabled, malformed, unavailable, stale, mismatched-currency, critical-balance and over-limit requests; it marks the warning range separately and reserves input plus maximum output tokens against both limits. Nine AI policy cases pass within `npm test` (114 total), TypeScript passes, and `git diff --check` passes. The gate is not called by an API and has no database/provider connection. Persisted usage, authoritative balance refresh, cost ledger, alerting and staging acceptance remain open.

## Phase 49 — Show AI server credential readiness

### BUILD-036 — Report secret presence without disclosing it

- **Before:** the Admin AI preparation page clearly said no provider health was available, but did not tell an authorized operator whether the server had the DeepSeek credential needed by the adapter.
- **Plan:** show only non-empty credential presence to `ai.view` users, label it as configuration evidence rather than connection health, and retain the no-call state until usage/context safeguards exist.
- **Result:** `APPLIED`, configuration indicator only. The page now distinguishes configured versus missing without rendering the secret or calling the provider; adapter validation trims whitespace. Three focused cases cover missing/blank/non-empty credential values. `npm test` passes (111 tests), TypeScript passes, and `git diff --check` passes. No database/provider request ran; usage, balance, rate limits, manual disable and staging acceptance remain open.

## Phase 48 — Keep SEO URLs on the canonical host

### BUILD-035 — Reject cross-origin canonical and structured-data URLs

- **Before:** `absoluteUrl` passed any URL-like value into `new URL`, so a protocol-relative or external URL could produce canonical, Open Graph, sitemap or JSON-LD links outside Meridian's canonical origin.
- **Plan:** keep same-origin absolute URLs valid, reject cross-origin/protocol-relative/backslash-host values, and cover public indexable metadata plus protected no-index settings.
- **Result:** `APPLIED`, SEO URL boundary only. URL generation now checks against the canonical site origin. Three focused tests reject external origins and verify public/protected metadata. `npm test` passes (110 tests), TypeScript passes, and `git diff --check` passes. No database/provider operation ran; full SEO/CMS integration, crawler and Core Web Vitals acceptance remain open.

## Phase 47 — Exercise AI provider safety core

### BUILD-034 — Add offline bounds and parsing coverage

- **Before:** the DeepSeek adapter had bounded input and streaming response parsing, but those protections were not directly exercised by the repository's unit suite; the server-only module could not be imported in Node's strip-only test runtime.
- **Plan:** extract provider-neutral validation, error and bounded JSON parsing into a dependency-free core while keeping network/secret use in the server-only adapter. Test limits using local responses and never contact DeepSeek.
- **Result:** `APPLIED`, offline safety coverage. The adapter imports the extracted core; five cases cover accepted and rejected message bounds, valid/malformed/oversized responses and safe token counts. `npm test` passes (107 tests), TypeScript passes, and `git diff --check` passes. No provider or database operation ran; production build and live acceptance remain open.

## Phase 46 — Restore application foundation CI

### BUILD-033 — Preserve support-case title narrowing in its DTO

- **Before:** GitHub Actions failed the foundation job's TypeScript step in both support list and detail routes because `supportCaseRecord` returned a nullable title even after validating it as a string. The database job passed. Every push to the open pull request triggered another workflow email.
- **Plan:** preserve the existing runtime validation and express the narrowed title/status/priority types in the safe support-case projection. Keep nullability for optional description/client update fields.
- **Result:** `APPLIED`, type-contract correction only. The validated required values now remain typed as non-null. `npm test` passes (102 tests), `next typegen` passes, `npm run typecheck -- --incremental false` passes, and `git diff --check` passes. No database or provider operation ran; browser tests/build were not run for this correction. The pushed correction was confirmed in GitHub Actions: foundation and database jobs both passed.

## Phase 45 — AI provider response bounds

### BUILD-032 — Cap provider response bytes before parsing

- **Before:** the server-only DeepSeek adapter bounded prompt and output fields, but `response.json()` buffered the entire upstream response before the content limit could be checked.
- **Plan:** enforce a 200 KB response-body ceiling while streaming, reject a larger declared `content-length` early, and preserve normalized provider errors without surfacing response contents.
- **Result:** `APPLIED`, provider boundary only. The adapter now reads at most 200 KB before JSON parsing and rejects missing, malformed, non-object or oversized responses. No provider request or database operation ran. `git diff --check` passes; tests/build not run. Prompt/context authorization, rate limits, usage accounting, escalation and staging acceptance remain open.

## Phase 44 — AI provider adapter foundation

### BUILD-031 — Add bounded server-side DeepSeek adapter

- **Before:** AI operations planning existed, but the repository had no provider adapter or chat route.
- **Plan:** introduce a provider-neutral completion contract and a server-only DeepSeek implementation with bounded input/output, timeout, secret isolation and normalized errors. Do not expose a route or invoke the provider in this increment.
- **Result:** `APPLIED`, adapter only. Added an injectable `AiProvider` contract and `DeepSeekProvider` targeting the configured DeepSeek endpoint; payload sizes/tokens/timeouts are capped and provider bodies/credentials are not surfaced in errors. No provider request or database operation ran. `git diff --check` passes; tests/build not run. Prompt/context authorization, endpoint, rate limits, usage ledger, escalation and staging acceptance remain open.

## Phase 43 — FAQ draft preparation

### BUILD-030 — Add validated FAQ draft review

- **Before:** FAQ records could be reviewed, but `content.manage` readers had no structured way to prepare a question, answer, category, ordering and featured state.
- **Plan:** add an authorized local draft form and review, validate bounded text/order fields, default to draft intent, and keep save/publication unavailable.
- **Result:** `APPLIED`, local preparation only. Added the FAQ draft route and list action for `content.manage`, including accessible validation and preview. Nothing is persisted or published. `git diff --check` passes; tests/build not run. Durable edits, consent/publishing rules, audit and public-render acceptance remain open.

## Phase 42 — AI operations preparation

### BUILD-029 — Add provider, context, usage and escalation workspace

- **Before:** the architecture requires provider-agnostic AI with DeepSeek first, strict context boundaries, balance/usage controls and human escalation; Admin had no AI operations destination.
- **Plan:** add a permission-gated preparation route that defines those dependencies and acceptance evidence without claiming live configuration or connecting mutations/provider calls.
- **Result:** `APPLIED`, preparation only. Added `/admin/ai` under Work navigation with provider/model, audience/context, usage/balance and human-escalation contracts. It reads no settings and performs no provider request or write. `git diff --check` passes; tests/build not run. Operational API authorization, provider integration, ledger, alerts, escalation and staging acceptance remain open.

## Phase 41 — Client project detail scope and failure handling

### BUILD-028 — Bound delivery reads and remove internal title fallbacks

- **Before:** project detail treated query failures as empty delivery data, read milestone/task collections without bounds, filtered task visibility after fetching, and could display internal titles when client-facing titles were absent. The project query did not apply an explicit individual/active-organization ownership filter in this loader.
- **Plan:** verify the signed-in account and direct profile or organization ownership using the current scope helper, bound visible milestones/tasks, require explicit task visibility, use only client-facing titles or a generic milestone label, and separate unavailable delivery details from a successful empty list.
- **Result:** `APPLIED`, app-level safety and state correction. Project summary data now fails closed on ownership/query errors; delivery reads are capped at 100 milestones/200 tasks and show unavailable rather than partial results; internal next-action/title fallbacks are removed. Tests/build not run. The organization membership table has no revocation field in the recovered schema, so membership-removal semantics and broader project-client mapping remain unverified alongside deployed RLS/storage and larger-scale query acceptance.

## Phase 40 — Paginated CMS and settings lists

### BUILD-027 — Replace first-100 list caps with stable pages

- **Before:** FAQ, blog, service, portfolio, team, testimonial and setting review queried a fixed first 100 rows and offered no path to older records.
- **Plan:** use deterministic primary/display ordering, stable ID tie-breakers, 50-row ranges and accessible previous/next links while preserving query failure states.
- **Result:** `APPLIED`, bounded list reads. CMS and settings pages now expose stable 50-row navigation and detect another page with a 51-row read. No edit or publication behavior changed. `git diff --check` passes; tests/build not run. Large-table query-plan/index review and record detail/edit workflows remain open.

## Phase 39 — Permission detail links

### BUILD-026 — Add catalog entry and grant detail pages

- **Before:** permission catalog and grant lists linked to per-record routes that did not exist.
- **Plan:** add exact permission-key and UUID grant views behind `permissions.manage`, and state that catalog/grant records do not independently confer effective access.
- **Result:** `APPLIED`, read only. Added catalog definition and grant scope/date detail routes with separate empty/error/not-found behavior. No approvals or revocations were added. Tests/build not run; live RLS, grant transactions and effective permission calculations remain open.

## Phase 38 — Audit event detail

### BUILD-025 — Add exact audit event review

- **Before:** the audit list linked rows to `/admin/audit-log/[id]`, but no exact-event route existed.
- **Plan:** add a UUID-validated, `audit.view`-gated record view using only the list's privacy-limited event columns.
- **Result:** `APPLIED`, read only. Added exact audit loading and detail view for action, summary, target and timestamp. Private payloads, network/session identifiers and write actions remain unavailable. Tests/build not run; deployed RLS and audit immutability acceptance remain open.

## Phase 37 — Notification record detail

### BUILD-024 — Add exact notification review route

- **Before:** the Admin notification list linked each row to `/admin/notifications/[id]`, but that detail route did not exist.
- **Plan:** add an exact UUID-validated, permission-gated detail read using known notification columns; distinguish recipient read/dismiss state from delivery evidence.
- **Result:** `APPLIED`, read only. Added exact-record loading and `/admin/notifications/[id]`. It shows content, recipient ID, timestamps and explicitly says provider delivery is unverified. Tests/build not run; notification delivery attempts, provider status and retry operations remain open.

## Phase 36 — HR lifecycle preparation

### BUILD-023 — Add employee and contractor lifecycle checklist

- **Before:** HR record detail showed dates and engagement scope but had no structured preparation view for start, active review or exit checkpoints.
- **Plan:** add distinct employee/contractor checklists, keep access, project assignment, training and finance steps separate, and make selected checkpoints explicitly unsaved.
- **Result:** `APPLIED`, local preparation only. Employee and contractor records now present stage-specific checkpoints and a review step that cannot persist evidence or mutate status/access/assignment. Tests/build not run. HR workflows, due dates, evidence, approvals and enforcement remain open.

## Phase 35 — Support response preparation

### BUILD-022 — Separate client replies from internal follow-up

- **Before:** Admin support detail showed the case and disabled its update action, but offered no structured way to prepare a response while preserving the client/internal boundary.
- **Plan:** add an in-memory response preparation with independent client-facing and internal fields, validation, a review step and clear disabled persistence/sending state.
- **Result:** `APPLIED`, preparation only. The detail route now supports review of both distinct fields and states that nothing is stored, sent or transitioned. Tests/build not run. Assignment/scope, workflow transactions, audit, notification delivery and live acceptance remain open.

## Phase 34 — Public CMS review states

### BUILD-021 — Add FAQ review and fix content list failure states

- **Before:** the public FAQ table had no Admin route; CMS list queries hid database errors as empty lists, and the team screen selected a column absent from the recovered baseline (`title` instead of `professional_title`).
- **Plan:** add an authorized read-only FAQ list, distinguish query failure from no records across public CMS lists, order bounded results by known display/update fields, and alias the verified team title column.
- **Result:** `APPLIED`, read-only review. Added `/admin/faqs`, added query failure messaging and accessible table headers to shared Admin content lists, and corrected the team title selection. No content writes or publication behavior changed. Tests/build not run; pagination beyond the bounded 100-row lists, editing, consent and public rendering acceptance remain open.

## Phase 33 — SEO content review

### BUILD-020 — Add bounded SEO metadata and redirect review

- **Before:** the recovered baseline includes `seo_metadata` and `seo_redirects`, but Admin has no review surface. A stored rule does not establish that public routes consume it.
- **Plan:** add permission-gated, read-only review for known metadata/redirect columns with bounded pages, explicit query failures and navigation from Content. Do not expose schema JSON or enable edits.
- **Result:** `APPLIED`, review structure only. Added `/admin/seo` with metadata and redirect summaries and status/robots fields, plus the Content navigation link. No writes or public routing behavior changed. Tests/build not run; dynamic metadata, redirect execution, live RLS and page output remain unverified.

## Phase 32 — Public legal page readiness

### BUILD-019 — Replace internal legal paste-in placeholders

- **Before:** public privacy and terms pages instructed site visitors to paste text from an internal DOCX; supplied templates contain unresolved fields and require review.
- **Plan:** show a clear publication-pending notice, summarize draft topics and identify unresolved fields without presenting unfinished text as approved policy or contract terms.
- **Result:** `APPLIED`, public notices only. Privacy date/payment-provider/contact and applicable-law review gaps are stated; terms date/jurisdiction/contact and qualified legal review gaps are stated. No final legal obligation is represented. Tests/build not run; legal review and approved publication content remain open.

## Phase 31 — Safe settings review

### BUILD-018 — Stop rendering raw setting values

- **Before:** `/admin/settings` selected and rendered unrestricted `site_settings.value` data through a generic table, without explicit load failure handling.
- **Plan:** preserve `settings.manage`, query only key and update timestamp, order/bound the result, and state that editing remains disconnected.
- **Result:** `APPLIED`, read-only screen. Raw values are no longer selected or rendered; error state is reflected in page description. Tests/build not run. Per-key ownership, sensitivity, edit validation and audited writes remain open.

---

## Phase 30 — Recovery preparation

### BUILD-017 — Add backup and restore readiness guide

- **Before:** the architecture requires backup inventory, restoration procedures and recovery evidence; none was connected or located in the recovered baseline.
- **Plan:** add a permission-gated recovery checklist with pre-incident, restore and post-restore checkpoints, while reporting no operational status and keeping evidence writes disabled.
- **Result:** `APPLIED`, guidance only. Added a runbook preparation view, clearly stating backup and restore evidence is unavailable. No restore was run or claimed. Tests/build not run. Inventory, schedule, encrypted backup verification, restore drill and recovery targets remain open.

---

## Phase 29 — Privacy request preparation

### BUILD-016 — Add unsaved privacy request workspace

- **Before:** public privacy terms exist as placeholder text, and no privacy request or retention table is present in recovered API metadata.
- **Plan:** provide a permission-gated preparation guide for common privacy request types and verification/retention checkpoints; collect no personal details and persist nothing.
- **Result:** `APPLIED`, preparation only. Added an unsaved request guide and disabled submission. No personal information is collected. Tests/build not run. Actual policy text, legal review, request schema, identity proofing, deadlines, legal hold, retention and completion evidence remain open.

---

## Phase 28 — Incident response preparation

### BUILD-015 — Add unsaved incident readiness workspace

- **Before:** architecture sections 48–49 require Minor/Major/Critical incident response and recovery; recovered PostgREST schema contains no confirmed incident table.
- **Plan:** add a permission-gated preparation page with those severities and response checkpoints, clearly identify it as unsaved, and leave persistence disabled.
- **Result:** `APPLIED`, preparation only. Added severity guidance, response checklist, visible schema limitation and disabled record action. Nothing is persisted or dispatched. Tests/build not run. Incident schema, roles, transitions, audit, notification, retention and restore acceptance remain open.

---

## Phase 27 — Governance navigation

### BUILD-014 — Link permission governance workspaces

- **Before:** Admin navigation linked only to the permission request list; catalog and grant register required manually entering URLs.
- **Plan:** add direct links within the existing People navigation group and preserve each page's independent server permission check.
- **Result:** `APPLIED`, navigation only. Added links to permission requests, catalog and grant records. No authority or database behavior changed. Tests/build not run.

---

## Phase 26 — Permission grant register

### BUILD-013 — Add bounded read-only grant review

- **Before:** request and catalog review existed, but recorded grants had no bounded overview.
- **Plan:** read only recovered grant columns behind `permissions.manage`, paginate deterministically, show record lifecycle dates and explicitly avoid claims of effective access.
- **Result:** `APPLIED`, structure only. Added a read-only grant register with recorded/scheduled/expired/revoked labels derived from timestamps. Revocation and other grant writes remain disconnected. Tests/build not run; live RLS and effective authority remain unverified.

---

## Phase 25 — Permission catalog structure

### BUILD-012 — Add bounded catalog review

- **Before:** permission requests had list/detail views but no bounded catalog browse for the registered keys and sensitivity labels.
- **Plan:** retain governance access, read recovered catalog columns only, page 25 deterministically, and make clear that metadata grants no access.
- **Result:** `APPLIED`, structure only. Added a paged catalog review with key/name/domain/description/sensitivity fields. No request or grant writes. Tests/build not run; catalog visibility policy, approval, grant lifecycle and live RLS remain open.

---

## Phase 24 — Permission request details

### BUILD-011 — Add scoped request detail review

- **Before:** the permission request list linked to generic detail paths without a request detail implementation.
- **Plan:** validate UUID, repeat `permissions.manage`, fetch at most two exact-ID rows through the user-bound client, show the recovered request/scope/review fields, and keep decisions disabled.
- **Result:** `APPLIED`, structure only. Added an exact-ID detail read, not-found/unavailable handling and a read-only request/review panel. No grant or decision write. Tests/build not run. Authorization beyond the list permission, approved scope semantics, self-approval prevention, transaction/audit/RLS remain open.

---

## Phase 23 — Permission request structure

### BUILD-010 — Replace raw permission request table

- **Before:** `/admin/permissions` showed a 100-row request table without requester, requested scope, expiry, current approver or query failure state.
- **Plan:** preserve `permissions.manage`, project only recovered request fields, paginate 25 deterministically, and keep approvals/grants disconnected.
- **Result:** `APPLIED`, structural work only. Added safe request DTOs and bounded review states showing requester, key, reason, requested scope/window and recorded review status. No approval or grant operation was added. Tests/build not run. Approval chains, self-approval prevention, grant/revoke/expiry transactions, audit and deployed RLS remain open.

---

## Phase 22 — Audit review structure

### BUILD-009 — Bound the Admin audit log

- **Before:** `/admin/audit-log` loaded 100 records with no stable order, paging or explicit unavailable state.
- **Plan:** retain `audit.view`, use the recovered actor-safe event columns only, page deterministically by 25, and omit before/after JSON, IP and session data.
- **Result:** `APPLIED`, structural work only. Added bounded read-only event review with explicit query failure handling and stable ordering. Immutability, deployed RLS and event completeness are not established by this screen. No tests or build were run.

---

## Phase 21 — Admin notification structure

### BUILD-008 — Replace raw notification table with bounded review

- **Before:** `/admin/notifications` loaded 100 rows without stable ordering, pagination or explicit database failure state.
- **Plan:** retain `notifications.manage`, use recovered notification columns in a safe DTO, page 25 deterministically, and present recorded content/recipient/read/dismissal state without adding writes.
- **Result:** `APPLIED`, structural work only. Added a bounded Admin notification review with stable ordering, safe projection and unavailable state. Delivery, read/dismissal actions and live acceptance remain deferred. This increment has not been tested or built.

---

## Phase 20 — Support case structure

### BUILD-007 — Add bounded Admin support list and case detail

- **Before:** `/admin/support` selected up to 100 raw case rows without pagination, explicit query failure state, or a case detail route. The existing workflow API can change case state, but its complete transaction, audit, notification and deployed RLS contracts have not been reconciled.
- **Plan:** use the existing `clients.view` boundary, a 25-row deterministic page, a safe field projection that omits `internal_notes`, and scoped UUID detail lookup. Keep case updates disabled while SQL integration remains deferred. Preserve existing client support behavior.
- **Result:** `APPLIED`, structural work only. Added bounded case list/detail screens with explicit unavailable and not-found handling, recorded client-facing context, linked-record presence and a disabled update action that explains the pending transactional/audit contract. No SQL or live case mutation was performed. Automated tests and build were not run in this increment; prior repository checks do not verify this change. RLS, workflow transaction, internal routing, assignment, replies, audit/outbox and delivery remain open.

---

## Phase 19 — Internal operations structure

### BUILD-006 — Connect people, HR, knowledge and participant-only communication workspaces

- **Before:** People/HR show bounded raw tables without record journeys or query failures; Resources is unbounded with no reader/author/version acknowledgement surface. There is no internal conversation/channel workspace. Directory, HR, resource audience and private membership rules must remain distinct.
- **Plan:** add paginated permission-gated people and HR/contractor list/details; add resource audience checks, current-version reading, local author preparation/review and acknowledgement preparation without writes. Add a communication hub, current-member conversation/history and channel context without inventing channel-to-message relationships. Retain canonical roles, legacy compatibility and independent relationship/department/assignment concepts. Test permissions, private records, failures, no fake mutations and mobile navigation using isolated fixtures. Keep SQL, live operations and the saved goal unchanged.
- **Result:** `VERIFIED` for this structural increment. Added bounded directory, employee/engagement details, separate permission boundaries, resource audience/current-version reading, local draft/acknowledgement review and current-participant conversation/history/channel views. Resource access preserves working relationship, department, publication and creator boundaries; contractor shared resources additionally require an active own engagement within its date bounds. Internal communication requires verified internal working context and actual participation, with current project membership or independently authorized global project viewing for linked projects, and matching departments for linked channels. Contractor project communication remains closed until its dedicated engagement/assignment scope is reconciled. New preparation, acknowledgement, lifecycle and internal send actions make no writes. Corrected textarea label associations after validation. All 102 unit tests, TypeScript and the final production build pass. The complete 57-case offline browser regression passed; the final project/department guard build then passed eight focused internal/project-team checks. Coverage includes canonical role versus relationship separation, HR denial, bounded lists/history, current/expired engagements, staff/contractor/department resource boundaries, old versus current acknowledgement evidence, no fake saves/publications/acks, private/left participation, stale project/department scope, unexpected private rows, failures and mobile access. Desktop/mobile captures were inspected and test-owned servers stopped. No SQL change, live verification account or real HR/resource/acknowledgement/communication/provider operation ran. Full lifecycle/governance, scoped exceptions, contractor project communication, publication/version transactions, larger scopes, direct API/RLS/storage enforcement and real delivery acceptance remain open. The saved goal is unchanged.

---

## Phase 18 — Remaining Client Portal overview and record structure

### BUILD-005 — Connect billing history, referral and meeting details with honest overview states

- **Before:** payment/referral/meeting failures can look empty; payment return status bypasses the invoice read gateway and overclaims provider evidence. Referrals assume NGN despite having no currency field. Meeting links/minutes and project summaries need explicit application scope. Dashboard metrics are inferred from unbounded reads and silently replace unavailable evidence with zero.
- **Plan:** reuse the authorized invoice read API for payment/receipt history, bound and scope payment-reference return reads/polling without invoking a provider, and show recorded status rather than settlement proof. Add bounded own-referral and scoped meeting list/details, safe join links and client-approved minutes. Replace unbounded project summaries and speculative dashboard metrics with bounded scoped previews, independent failure states and connected next steps. Preserve existing records, invoice/payment initiation, Admin meeting work and approved scope. Test with offline fixtures; defer SQL, live verification and all real financial/provider actions.
- **Result:** `VERIFIED` for this structural increment. Added invoice-authorized payment/receipt history with exact decimal display and receipt validity states; active-account/reference/invoice-bound return reads and private/no-store status polling; bounded own referral list/details without an invented currency or referred-project access; scoped meeting list/details, safe joins and approved client minutes with independent failures; and bounded dashboard/project previews with explicit unavailable counts and genuine notification updates. Removed the unused unbounded identity/project/meeting readers and stopped inferring aggregate metrics or zero progress from missing evidence. Existing invoice payment initiation, authorized file access and Admin meeting behavior remain connected. All 95 unit tests, 50 offline browser tests, TypeScript and the final production build pass. Browser coverage verifies large decimal precision, voided receipt state, denied/foreign/inconsistent payment returns, read-only polling recovery, own-referral paging/privacy, meeting scope/time zones/private minutes, independent dashboard failures, scoped project pagination, signed-out/API boundaries and mobile navigation/overflow. Desktop/mobile captures were inspected and test-owned servers stopped. No SQL change, live verification account, real payment/referral/meeting mutation or provider transaction ran. Full settlement/refund/adjustment acceptance, non-invoice/organization return mappings, referral currency/payout evidence, attendee-only meeting mappings, larger scopes and deployed RLS/storage remain open. The saved goal is unchanged.

---

## Phase 17 — Client communication and notification structure

### BUILD-004 — Bound conversations and connect notification review safely

- **Before:** message lists load all accessible conversations and their complete histories; failures look empty or missing. The thread page has no explicit current-membership/client-context checks or closed-state composer gate. Notification links accept arbitrary stored destinations, and updates lack detail/filter/pagination states. Composer errors can expose raw provider text and discard the page through a full reload.
- **Plan:** add request-bound bounded conversation/thread and notification reads, current conversation membership plus organization/project checks, client-safe projections and private message-type handling. Keep notifications distinct from conversations, constrain action links to known Portal routes, and show stored read state without fabricating read/dismissal changes. Retain the existing message insert integration with validation, duplicate-click protection, draft-preserving generic errors and accurate acknowledgement. Test only with isolated responses; do not run SQL or live message/notification operations, and keep the saved goal unchanged.
- **Result:** `VERIFIED` for this structural increment. Added bounded conversation inboxes and latest/earlier history, explicit current-membership and client project/organization checks, private message-type exclusion and deleted-body masking. Closed/unknown states and earlier pages do not offer sending. Notification lists/details now provide recipient-only all/unread pages, stored read state and safe Portal links without read/dismissal writes. Removed the old unbounded readers. The existing reply insert path keeps trimmed/limited content, blocks duplicate clicks, preserves failed drafts, hides raw provider errors, offers a draft-preserving route refresh and acknowledges saves without claiming delivery/read status. All 89 unit tests, 44 offline browser tests, TypeScript and the final production build pass. Coverage includes scoped pagination/history, removed/internal/foreign content, revoked/left memberships, query failures, reply request/acknowledgement and refresh recovery, safe notification destinations, no notification writes, signed-out denials and mobile layout/navigation. Corrected the offline fixture's repeated-ID filter handling before the final pass. Desktop/mobile captures were inspected and test-owned servers stopped. No SQL change, live verification account, real message/notification write or provider transaction ran. Deployed classification mappings and RLS/write rules, larger scopes, durable idempotency, attachments/mentions/realtime, audit/outbox and real delivery acceptance remain open. The saved goal is unchanged.

---

## Phase 16 — Account, booking and document structure

### BUILD-003 — Add account-setting preparation and connected booking/document workspaces

- **Before:** profile details have no edit/preferences surface; bookings/documents are unbounded list-only reads that collapse query failures into empty states. Bookings lack explicit account filters and documents rely on visibility alone at the application layer.
- **Plan:** build bounded account-owned booking and account/active-organization/project-scoped document lists/details with safe projections and explicit failures. Keep guest booking ownership separate from email matches, and retain authorized file opening while handling failures. Add profile/preferences and consultation preparation with validation, review/edit and disabled save/send controls; never imply a reservation, profile update or persisted preference. Test with isolated provider responses, including foreign/malformed records, mobile use and no writes. Keep SQL/live checks deferred and the saved goal unchanged.
- **Result:** `VERIFIED` for this structural increment. Added current-profile and notification-preference preparation/review, bounded account-only booking lists/details, time-zone-aware call preparation, and explicitly scoped current-document lists/details. Removed the old unbounded booking/document readers. Missing preferences remain distinct from failed reads; no default, profile edit, delivery preference, booking, payment or legal response is fabricated. Save/send stay disabled and new preparation forms emit no writes. Document projections omit storage/media/actor metadata, organization membership cannot be bypassed through a direct owner or project, and unexpected foreign/private rows fail closed. Existing file opening retains the authorization gateway with timeout/transport/JSON/unsafe-link recovery and a new-tab fallback. Corrected select label associations and UTC date rendering for offset timestamps. All 83 unit tests, 38 isolated-provider browser tests, TypeScript and the final production build pass. Browser checks cover prepared edits/reload, missing/unavailable preferences, no-write call requests, pagination, guest/foreign data denial, invalid attached times, document privacy, file recovery and mobile reachability/overflow. Offline desktop/mobile captures were inspected and test-owned servers stopped. No SQL change, live verification account or external provider transaction ran. Scoped RLS/storage acceptance, durable settings, reservations/rescheduling, payment and exact version-sharing/history remain in the integration backlog. The saved goal is unchanged.

---

## Phase 15 — Client Portal structure

### BUILD-002 — Connect client enquiries, organizations, support and delivery review

- **Before:** the Portal has no dedicated enquiry, organization or support workspace, and project completion has no client review surface. Existing project task rendering also treats missing visibility as visible.
- **Plan:** add bounded request-bound client lists/details and review-only preparation forms, explicit individual/active-organization scope checks, safe client projections and delivery-review states. Keep guest enquiries separate from accounts and never infer ownership from matching email. Extend navigation and mobile access, and exclude internal explanations, routing, priorities and staff notes. New forms must not submit, approve, send email or report a saved state. Test with the isolated provider; keep SQL/live checks deferred and preserve the saved goal.
- **Result:** `VERIFIED` for this structural increment. Added bounded enquiry/support lists and safe client details, active-membership organization views, request preparation/review and stage-gated delivery-response preparation. Explicit account/organization filters and returned-row checks reject foreign records without email-based access; internal notes, staff routing and triage stay out of client DTOs. Task reads are project-bound and absent/unknown visibility stays private. New forms retain edits in memory, emit no submission and cannot record consent, approval or completion. Portal navigation includes these workspaces, mobile logout and Escape/focus return. All 78 unit tests, 31 isolated-provider browser tests, TypeScript and the production build pass. Desktop/mobile offline captures were inspected and test-owned servers stopped. No SQL, live Supabase fixture, email, payment or external provider operation ran in this pass. Live RLS/membership revocation, durable submissions, versioned consent, delivery evidence and completion transactions remain open. The saved goal is unchanged.

---

## Phase 14 — User-directed structure-first application work

### BUILD-001 — Prioritize connected screens and workflow structure

- **Instruction:** the user reports applying the invoice API SQL and explicitly asks to focus on application structure, deferring further SQL wiring. This changes implementation order, not the approved architecture-led scope or four-role model. Do not change the saved goal.
- **Plan:** add a connected commercial workspace, agreement preparation/review, activation-readiness review and an Admin project detail workspace. Preserve authorization and honest loading/empty/unavailable states. New preparation/review interactions must not fabricate persistence, legal acceptance, payment success or activation. Use isolated browser fixtures to verify navigation and forms; defer live Supabase checks, schema changes and SQL requests.
- **Result:** `VERIFIED` for this structural increment. Added the commercial lifecycle hub; agreement list/detail and source-linked preparation/review; activation list/detail/readiness; a bounded Admin project list and detail workspace with overview/delivery/team/updates/documents sections; lifecycle navigation through billing; and collapsed mobile Admin navigation. Local preparation emits no write request and explicitly remains unsaved; save/issue/revision/activation actions are disabled. Unknown financial clearance never becomes a completed prerequisite. All 72 unit tests, 25 browser tests, TypeScript and the production build pass. Browser coverage includes cross-screen links, list pages, edit/review retention, no fake saves, activation gating, project section failures, signed-out/Client denials and mobile reachability/overflow. Offline desktop/mobile captures were inspected. No new SQL, live Supabase verification fixture or provider operation was performed. Invoice API installation remains user-reported, with live verification deliberately deferred. The saved goal is unchanged; full persistence, permissions/RLS/provider acceptance and the rest of the application remain in the blueprint.

---

## Phase 13 — Issued invoice access through a bounded read API

### DB-010 — Recover invoice policy evidence and add a client read gateway

- **Before:** the user supplied all seven deployed project/invoice policies. Invoice SELECT permits its `client_id` or `finance.manage`, without issued/account-state/organization-membership conditions; live Client SELECT remains denied by table privileges. Project access additionally delegates to unrecovered membership helpers. Broad table grants would expose the invoice policy's draft/organization gaps and do not solve access to related billing tables.
- **Plan:** preserve the supplied evidence, table grants, all existing policies and finance writes. Add one narrowly scoped, owner-executed read-only RPC for bounded invoice lists/details, checking active profiles, issued status and individual ownership or active organization membership. Project billing contact alone must not bypass removed organization membership. Return explicit client-facing projections and exact decimal balances, with no arbitrary SQL/owner parameters. Connect portal reads to the RPC and reject unavailable/malformed responses without a direct-table fallback. Test real PostgreSQL isolation/ACL/precision cases before handing off SQL.
- **Result:** `VERIFIED` locally / `NEEDS-DB` live. Preserved the exact seven supplied policies. Prepared `003_client_invoice_read_api.sql` with required-column/numeric/owner/function-identity preconditions and explicit authenticated-only RPC execution. Seventeen new real PostgreSQL cases pass, alongside the 38 maintained database checks; all 69 unit and 20 browser checks, TypeScript and production build pass. Tests confirm active/issued individual and organization reads, hidden foreign/draft/missing records, revoked/inactive denial, protected projections, exact balances, bounded history/pages, no existing data/grant/policy/helper changes, no anonymous/service execution or invoice writes, and repeat-install safety. Portal reads are RPC-only, validate DTOs and preserve decimal strings through display/payment-request serialization. The offline payment-request test stops before provider invocation. The live verifier is prepared for empty-client/missing-ID smoke checks after SQL Editor installation. No live SQL, financial fixture, payment/provider operation or saved-goal change was made. Full deployed ownership fixtures, legacy project helper/RLS/column review and finance/provider acceptance remain open.

---

## Phase 12 — Project/invoice access and connected enquiry workflow

### DB-009 — Establish project and invoice access from live evidence

- **Plan:** repeat disposable-client checks and inspect project/invoice reads for the signed-in Client and backend roles. Probe UPDATE only with the impossible `id IS NULL` filter on non-null primary keys, so no business record can change. Keep actual row ownership tests separate from table privilege checks; empty tables are not proof of tenant isolation. Do not create financial records or grant speculative privileges. Remove all test-owned accounts and preserve remaining gaps explicitly.
- **Result:** `PARTIAL` / `NEEDS-DB`. The fresh live run confirmed Client project SELECT 200/empty and a title UPDATE with the impossible primary-key filter 204; this is not an actual-row ownership/write test. Client invoice SELECT/description UPDATE returned 403/42501 for `invoices`. Backend UPDATE is denied on both tables. No project/invoice row was available as a positive control. Both disposable accounts/profiles were removed; profile checks still pass. Prepared a single-result read-only catalog inventory for deployed grants, column privileges, policies, helper metadata and trigger identities. The inventory executes in the PostgreSQL fixture, and all 38 database checks pass. Deployed inventory output and representative ownership/organization/visibility fixtures are still required before access signoff or a safe invoice grant repair. No live SQL/grants or business records were changed.

### FIX-023 — Connect enquiry review to proposal drafting

- **Before:** `/admin/inquiries` displays at most 100 raw rows without pagination, explicit errors or a detail workflow. Proposals have a confirmed `inquiry_id` foreign key but draft creation does not connect it to an enquiry.
- **Plan:** build bounded searchable enquiry lists, an authorized detail view and a contextual proposal entry point. Retain explicit recipient selection, validate the source enquiry on the server, preserve its ID as immutable draft provenance and keep guest/account/enquiry identities separate. Do not invent enquiry transition enums or claim complete commercial activation.
- **Result:** `VERIFIED` in application checks. Added bounded/paginated enquiry searches and detail/review/contact/consent context. A source enquiry seeds proposal terms while leaving the recipient unselected; the server verifies source access again before saving `inquiry_id`. Ordinary edits reject provenance changes and saved drafts link back to review. The authenticated offline browser flow covers guest enquiry → explicit recipient → persisted draft → source/related-proposal navigation, errors, missing sources and Client denial. All 62 unit tests, 19 browser tests, TypeScript and the production build pass. Live staff CRM writes, database provenance enforcement, review transitions, audit/outbox atomicity and the remainder of W03 stay open. No live business data or schema changed.

### FIX-024 — Distinguish unavailable billing data from empty invoices

- **Before:** confirmed live Client invoice SELECT denial was silently rendered as “No invoices yet”; invoice-detail query errors became 404 and child-query failures could be mistaken for no recorded payments.
- **Plan:** return explicit read outcomes, show a useful billing error instead of an empty list/404, and withhold balances/payment controls if dependent invoice data cannot be loaded. Verify those failure paths with an authenticated offline provider.
- **Result:** `VERIFIED` in application checks. Invoice list and detail now render explicit unavailable states for query errors. A failed items/payments/receipts/project/milestone query prevents rendering a partial balance or payment controls; genuine missing records retain 404 behavior. Authenticated offline browser checks cover denied list/detail reads and a readable invoice with denied payment reads. All 19 browser checks pass, together with 62 unit tests, TypeScript and the production build. This fixes error handling, not the live invoice grant or full finance workflow.

---

## Phase 11 — Evidence-based profile update repair

### DB-008 — Verify the live repair and recover only contact-field UPDATE privileges

- **Before:** the user reported successful SQL Editor execution of DB-007. Two live disposable-account checks no longer returned `42P17`, but own-name writes failed with HTTP 403 / `42501`. Bounded diagnostics identify `permission denied for table profiles`, including on protected-field attempts; that does not yet prove the field guard executes. All four test accounts and profiles were removed. Known other-client profiles remain unreadable and anonymous reads of seven private tables remain denied.
- **Plan:** reproduce missing UPDATE privileges in isolated PostgreSQL, then test an authenticated-only column grant for `full_name` and `username`. Preserve RLS, protected-column denials, unrelated grants and service-role SELECT-only access. Prepare the smallest SQL Editor follow-up with repair preconditions; do not claim successful live writes until the user applies it and the disposable-account verification passes.
- **Recheck plan:** the user reports that the follow-up grant succeeded in SQL Editor. Re-run the disposable-account checks, now confirming both full name and username are persisted, other-client profile reads/writes stay denied and protected status cannot change. Confirm cleanup before recording success.
- **Diagnostics:** added a strict classifier that records only fixed categories and bounded SQL object identifiers; arbitrary error text and response bodies are discarded. All 59 unit tests pass. The pre-grant failed report is preserved as `supabase/baseline/profile-contact-grant-before.json`.
- **Result:** `VERIFIED` for this profile fix, locally and live. All 21 focused PostgreSQL tests pass, including the reproduced missing-privilege denial, contact-only edits, protected-column denial, other-client write denial, server timestamps, idempotency and refusal when a guard or policy differs. The user reports applying `supabase/repairs/002_profile_contact_update_grant.sql`. The fresh live check at `2026-12-26T19:01:26.724Z` persisted both full name and username (HTTP 204), confirmed another known-existing test profile remained hidden and unmodified, and rejected protected self-deactivation (403/42501). Anonymous reads of seven private tables remain denied; service-role UPDATE remains denied. Both new test accounts and their profiles were removed; no cleanup journals remain. The sanitized report now has `profile_update_verified: true` and overall `verification_status: partial` because other business/organization boundaries still need fixtures and baseline recovery. All 59 unit tests pass on this recheck. Existing customer records, financial operations and emails were untouched.

### DB-007 — Remove the recursive check without allowing account-field forgery

- **Evidence:** the user supplied the actual profile policy inventory. `profiles_self_update` has a `WITH CHECK` subquery selecting `profiles.role` from `profiles`. The SELECT policy and all eight listed role/permission helpers are separately known; the helpers are postgres-owned SECURITY DEFINER functions with explicit search paths.
- **Plan:** reproduce the exact policy failure in isolated PostgreSQL. Change only the known UPDATE policy's check, retaining its row ownership and existing SELECT policy. Protect ordinary authenticated updates with OLD/NEW comparisons so only names/usernames can change; guard role, relationship, employment, suspension, email, IDs and other fields. Preserve existing backend/owner authority and table grants. Refuse application if the observed policy or repair object identities have changed.
- **Live verification plan:** the user reports successful SQL Editor application and explicitly requests verification. Re-run the HTTPS checks with two disposable active Client accounts, verify own-name updates, other-client read/write denial and protected-field rejection, then remove and confirm removal of both fixtures. Leave existing customer records and all live SQL/grants unchanged.
- **Result:** `VERIFIED` locally. The actual supplied policy reproduces `42P17`; the targeted repair passed 18 focused PostgreSQL cases, 35 combined database tests and 56 unit tests before DB-008. Tests confirm safe edits, protected account fields, cross-client/staff boundaries, active-account checks, metadata spoofing resistance, later-trigger protection, server timestamps, no data/grant/helper/SELECT-policy changes, repeat application and policy-drift refusal. The user subsequently reported successful SQL Editor application. The first live recheck revealed a separate missing contact UPDATE privilege. DB-008 records the tested narrow grant, user application and successful live profile verification.

---

## Phase 10 — Supplied SQL connection and runtime access diagnosis

### DB-006 — Database URL received; Cloud TCP access unavailable

- **Evidence:** `DATABASE_URL` is ready in the running environment, parses as a PostgreSQL Session pooler URI on port 5432, matches the configured project's username and contains no password placeholder. No URI or credential value was logged.
- **Connection checks:** direct resolution failed with `EAI_AGAIN`; the inherited proxy denied the database CONNECT with HTTP 403. The live proxy policy explicitly reports TCP disabled and no granted TCP endpoints; the startup policy reports no configured VPN. Authentication and SQL execution were not reached, so the password is not yet verified.
- **Action:** preserve the supplied binding, record the network limitation and use the authorized SQL Editor metadata route. Do not bypass the TCP policy, disable TLS, reset the password again or substitute an API key. Consolidate the profile policy inventory to one read-only JSON result for easier export.
- **Result:** SQL access `BLOCKED` by runtime capability; authentication remains untested and no live SQL ran. The single-result policy inventory passed against isolated PostgreSQL, with all 17 database checks passing. Application work can continue independently.

---

## Phase 9 — User-directed goal restoration

### GOAL-001 — Restore architecture authority and record approved amendments

- **Instruction:** the user explicitly requested restoring the original goal and adding the approved changes, while following the uploaded architecture.
- **Change:** restored an architecture-led saved objective covering the original full application scope. The approved amendments are V9 as the working base, the four canonical roles with legacy/relationship/scope compatibility, and preservation/reconciliation of useful work and fix-log evidence. Added the exact saved wording to `docs/PROJECT_GOAL.md` and linked it from the blueprint.
- **Result:** the goal service confirmed `active`. No application behavior, database settings or records changed in this step. Future saved-goal edits require explicit user instruction.

---

## Phase 8 — V9 workspace reconciliation

### FIX-020 — Preserve V9 fixes and independently developed application work

- **Before:** V9 `fe07fbf` descends from the original workspace base `53cc6b7`, but lacks independently developed recovery/invite/password flows, centralized authorization, proposal screens, the client commercial candidate and regression suites. Five tracked paths overlap.
- **Plan:** use V9 on local branch `work/reconcile-v9`; retain its environment resolver, response-bound auth cookies, scoped proxy, admin authentication backstop, 404 boundaries and development CSP fixes. Reconcile overlapping auth/config paths explicitly. Keep the original checkout intact.
- **Result:** `VERIFIED` locally. V9 fixes and independently developed work are reconciled. Callback cookies, bare provider redirects, recovery/invite handling and proposal behavior pass browser checks. The original checkout is intact. No live migration or permission changes were applied.

### FIX-021 — Adopt the user-confirmed four-role model compatibly

- **Before:** V9 specifies `super_admin/admin/staff/client` while live checks recognize legacy names. The user explicitly selected V9's four-role model during reconciliation.
- **Plan:** canonical roles with legacy aliases, account-state/grant validity checks and consistent server authorization. Preserve existing users and records; schema/backfill decisions require the actual baseline.
- **Result:** `VERIFIED` in application tests. Canonical roles and legacy aliases pass account-state, authority and grant-boundary tests. Unknown roles fail closed. Database role/default-policy reconciliation remains `NEEDS-DB`.

### DB-005 — Review imported migrations before deployment

- **Finding:** `0000_restore_standard_grants.sql` grants ALL privileges on all public tables, routines and sequences to anon/authenticated/service_role, including future objects. `0001_client_first_foundation.sql` replaces `is_staff()` and can alter an existing `clients` table despite its introductory guarantee. Neither proves that the recursive profile-update policy is repaired.
- **Change:** preserved upstream SQL as review copies under `supabase/candidates/v9/`, outside executable migrations. Added `supabase/MIGRATION_REVIEW.md`, including the staff-scope conflict, helper replacement, existing-table behavior and ownership mapping requirements. No live SQL was applied.
- **Status:** `NEEDS-DB`.

### FIX-022 — Wait for the final PostgreSQL test server

- **Before:** the first V9 database run failed in setup with `database system is shutting down`: `pg_isready` had accepted the image's temporary initialization socket before the final server started.
- **Plan:** probe TCP loopback inside the isolated container. The temporary initialization server listens only on its Unix socket, so the probe waits for final startup.
- **Result:** `VERIFIED`: all 17 PostgreSQL checks pass after the readiness correction. The consolidated workspace also passes 51 unit and 15 browser tests plus TypeScript/build. Temporary test processes and containers were cleaned up.

---

## Repository state at handoff (audit baseline)

Verified by inspection on this checkout:

| Item | Finding |
| --- | --- |
| Last commit | `53cc6b7 Fix Supabase auth session handoff` (added `proxy.ts` + `lib/supabase/proxy.ts`) |
| SQL migrations in repo | **None** — no `supabase/` dir, no `*.sql`. Live schema is only in Supabase project `aveyovkshhduzpimsgam`. |
| `node_modules` | Absent at start. Installed during this session. |
| `package.json` vs `package-lock.json` | package.json pinned `next@16.3.8`; lockfile still pinned `16.2.10`. `npm ci` would not reflect the intended version. |
| TypeScript | `npm run typecheck` — **pass** on baseline. |
| Production build | **fail** without Supabase env (expected; public ISR pages query Supabase during page-data collection). |
| Roles in live code | `founder`, `ceo` + `role_permissions` / `permission_grants` (NOT the revised `super_admin/admin/staff/client`) |
| Client model in live code | `client_id` / `client_organization_id` on `projects`/`invoices` (NOT the revised unified `clients` table) |

> The revised client-first model therefore needs a **reconciliation migration**, not a blind rewrite.
> See `docs/SCHEMA.md`.

---

## Phase 7 — Database privileges (BLOCKER found by live audit)

### DB-003 — `service_role` and parts of `anon` have no table privileges (historical candidate; do not execute)

- **Before (verified live, service-role + anon keys):**
  - service_role: **403 permission denied** on `profiles, projects, invoices, notifications,
    blog_posts, portfolio_projects, services, inquiries, documents, media_files, milestones,
    project_tasks, payments`.
  - anon: **401** on `services`, `testimonials`, `team_profiles`; `blog_posts` -> **401
    permission denied for function has_permission**; `portfolio_projects`/`faqs` -> 200.
  - `clients` -> 404 (our migration is not applied yet — expected).
- **Impact:** service-role routes (contact submissions, notification dispatch, AI settings)
  fail; the public blog renders empty; admin content pages error.
- **Cause:** objects in `public` were created without Supabase's standard default privileges.
- **Historical change:** added `supabase/migrations/0000_restore_standard_grants.sql`, which
  grants broad privileges across public tables, routines and sequences.
- **Superseding result:** `STALE—DO NOT RUN`. Later static review in
  `supabase/MIGRATION_REVIEW.md` showed this candidate grants `ALL` to `anon`,
  `authenticated` and `service_role`, including execution of routines whose bodies are
  unavailable. The earlier service-role 403 observations are historical and do not prove
  current grants. Recover current object privileges and RLS, then plan narrow grants.

### DB-004 — How to become `founder` / `ceo` (legacy instruction; superseded)

- The codebase's admin gate (`lib/admin-core.ts`) checks `profiles.role`:
  `founder` = full access, `ceo` = admin, otherwise `role_permissions` / `permission_grants`.
- The old one-time SQL suggestion to set `profiles.role = 'founder'` is not approved under
  the later canonical role amendment. The canonical app roles are `super_admin`, `admin`,
  `staff` and `client`; protected governance and legacy compatibility still require a
  verified permission contract.
- **Superseding result:** `STALE—DO NOT RUN`. This historic entry does not authorize role
  promotion or self-approved elevation.

---

## Verification performed this session

| Check | Command | Result |
| --- | --- | --- |
| Dependencies installed | `npm install --include=optional` | pass (114 packages) |
| Types | `npm run typecheck` | **pass** (after all fixes) |
| Lockfile alignment | `grep '"next"' package-lock.json` | `16.3.8` |
| Production build | `npm run build` (placeholder `.env.local`) | **pass** — `ƒ Proxy (Middleware)` listed, confirms `proxy.ts` is active |
| Redirect sanitizer | Node type-strip test of `safeNextPath` | **pass** — `//evil.com`, `/\evil.com`, `https://…`, `javascript:`, control chars all rejected |
| Live Supabase reachability | `GET /auth/v1/settings` + publishable key | **HTTP 200** — URL and key valid |
| Supabase auth config | settings payload | `disable_signup: false` (allow new users), `mailer_autoconfirm: false` (confirm email) — both match intent |
| Live HTTP routing | `next dev` on :3012 + curl | **pass** — see probes below |
| Live magic-link E2E | requires Supabase redirect allow-list + real email | `NEEDS-DB` / manual |

### Live dev-server probes (real app, real `.env.local`)

```
GET /login                     -> 200
GET /auth/callback (no code)   -> 307  /login?error=auth_callback   (safe failure)
GET /portal (unauthenticated)  -> 307  /login?next=/portal
GET /admin  (unauthenticated)  -> 307  /login?next=/admin
```

Dev log confirms `proxy.ts` executed on every request (`proxy.ts: 2.4s`, `50ms`, `32ms`, `36ms`),
and `.env.local` was loaded (`Environments: .env.local`). This verifies the authorization/routing
layer and the callback's safe-failure path end to end. Only the emailed-token click remains
unverified (needs an inbox).

### What the build output confirms

```
ƒ Proxy (Middleware)      ← Next.js 16.3.8 recognises the root proxy.ts
├ ƒ /auth/callback         ← dynamic route handler present
├ ƒ /portal                ← server-rendered, auth-gated
```

### Not yet verified (honest gaps)

- The SQL in `supabase/migrations/0001_client_first_foundation.sql` has **not been executed**
  against a live Postgres instance. It is written defensively (`if not exists`, `do $$` enum
  guards) but must be dry-run on a branch database first.
- The live magic-link round trip cannot be tested from here (no Supabase keys, no inbox).

---

## Open items (prioritised; live state not rechecked during structure-first work)

`STALE—DO NOT RUN` means the old action is retained only as history; use the replacement requirement in its item. `NEEDS-DB` means current database or staging evidence is required, not that the item is authorized for immediate SQL execution.

| ID | Priority | Item | Status |
| --- | --- | --- | --- |
| OPEN-001 | P0 | Staging magic-link → `/portal` → refresh → sign-out acceptance run, including exact callback destination | `NEEDS-DB` |
| OPEN-002 | P0 | Verify the intended Supabase callback allow-list in staging and production configuration | `NEEDS-DB` |
| OPEN-003 | P0 | Inspect the live `auth.users` trigger definition and verify signup/recovery behavior against the current profile contract | `NEEDS-DB` |
| OPEN-003b | P0 | Historical broad-grant candidate `supabase/migrations/0000_restore_standard_grants.sql`; recover table/function ownership, grants, definitions and RLS, then design minimum privileges per operation | `STALE—DO NOT RUN` |
| OPEN-003c | P0 | Historical instruction to assign `profiles.role = 'founder'`; use only the approved `super_admin/admin/staff/client` model and protected, non-self-approved governance after live policy review | `STALE—DO NOT RUN` |
| OPEN-004 | P1 | Reconcile current live schema and ownership keys against the blueprint; review migration candidates before creating a staged, additive migration plan | `NEEDS-DB` |
| OPEN-005 | P1 | Recover live `public.has_permission(text)` and helper definitions, ownership, search paths, execute grants and every dependent policy; preserve least privilege | `NEEDS-DB` |
| OPEN-006 | P1 | Run staged cross-tenant and assignment-scope RLS tests, including revoked relationships and organization membership | `NEEDS-DB` |
| OPEN-007 | P2 | Dependency advisories checked with `npm audit --audit-level=low`; Next.js was upgraded to pinned 16.5.3 and npm reports zero vulnerabilities. Recheck in CI and before release | `VERIFIED` |
| OPEN-008 | P2 | Confirm whether the historical broad Resend credential is still active; rotate/revoke through secret management if current evidence shows exposure | `NEEDS-OWNER` |
| OPEN-009 | P2 | Complete server-side validation coverage for remaining mutation routes; use the existing safe parsers where adequate and add a schema library only where it improves coverage | `OPEN` |

---

## Change log

| Date | Fix | Files |
| --- | --- | --- |
| this session | FIX-001..006 | `lib/supabase/env.ts`, `lib/supabase/{client,server,proxy,public,service}.ts`, `lib/auth/safe-next.ts`, `app/auth/callback/route.ts`, `app/login/page.tsx`, `app/admin/layout.tsx`, `components/portal/SignOutButton.tsx`, `lib/seo.ts` |
| this session | FIX-007 | `package-lock.json` |
| this session | FIX-009 | `scripts/verify-env.mjs` |
| this session | FIX-010 | `.gitignore`, untracked `tsconfig.tsbuildinfo` |
| this session | FIX-011 | `scripts/verify-env.mjs` |
| this session | ENV-001 | `.env.local` (local only, gitignored) |
| this session | FIX-012 | `components/NotFoundContent.tsx`, `app/not-found.tsx`, `app/(public)/not-found.tsx`, `app/portal/not-found.tsx`, `app/admin/not-found.tsx` |
| this session | FIX-013 | `proxy.ts` (scoped matcher) |
| this session | FIX-014 | `next.config.js` (dev/prod security headers) |
| this session | FIX-015/016/017 | `next.config.js`, `app/(public)/portfolio/page.tsx`, `app/(public)/blog/page.tsx`, `app/login/page.tsx` |
| this session | FIX-018/019 | `next.config.js`, `app/login/page.tsx`, `app/auth/callback/route.ts` |
| this session | DB-003/004 | `supabase/migrations/0000_restore_standard_grants.sql` |
| this session | docs | `fixlog.md`, `docs/SCHEMA.md`, `docs/PAGE-SPEC.md`, `supabase/migrations/0001_client_first_foundation.sql` |
## Phase 6 — Magic-link ROOT CAUSE (definitive)

### FIX-018 — Dev CSP blocked `eval()`, breaking React (and the login form)

- **Before:** the CSP had `script-src 'self' 'unsafe-inline' …` in **development**. React's dev
  client needs `eval()` (callstack reconstruction / dev overlay). Without it the client bundle
  errors with *"eval() is not supported in this environment"* and client interactivity —
  including the login form — does not work.
- **Change:** `'unsafe-eval'` is now added to `script-src` **only when `NODE_ENV !== production`**.
- **Result:** `APPLIED`. Verified dev header:
  `script-src 'self' 'unsafe-inline' 'unsafe-eval' https://challenges.cloudflare.com`.
  Production still excludes `'unsafe-eval'`.

### FIX-019 — `emailRedirectTo` query string caused Supabase to rewrite the redirect

- **Before:** the login page sent
  `emailRedirectTo = ${origin}/auth/callback?next=%2Fportal`. Supabase's redirect allow-list
  matches the URL **exactly**, so the `?next=` suffix failed to match and Supabase **silently
  fell back to the Site URL** (`https://www.meridiansolutions.agency`). The magic link therefore
  returned to production while the PKCE code-verifier cookie lived on `localhost` — login could
  **never** complete locally.
- **Proof (via the Supabase admin API, throwaway user created then deleted):**

  | requested `redirect_to` | Supabase produced |
  | --- | --- |
  | `http://localhost:3000/auth/callback` | honoured ✅ |
  | `http://localhost:3000/auth/callback?next=/portal` | rewritten to `https://www.meridiansolutions.agency` ❌ |
  | `http://127.0.0.1:3000/auth/callback` | honoured ✅ |
  | `https://www.meridiansolutions.agency/auth/callback` | honoured ✅ |

  Also confirmed user creation succeeds (`POST /auth/v1/admin/users` → 200), so the
  `handle_new_user` trigger is **not** blocking new clients.
- **Change:** removed the query string from `emailRedirectTo`. `next` is now carried in a
  short-lived `meridian_auth_next` cookie (set on the login page, read and cleared by the
  callback), so the redirect URL is exactly `${origin}/auth/callback` and matches.
- **Result:** `APPLIED`. `GET /login` → 200; `GET /auth/callback` (no code) →
  `307 /login?error=auth_callback`; `npm run typecheck` passes.

> **Conclusion on the long-standing auth failure:** the link never came back to the app's origin
> because of the redirect allow-list mismatch (plus, in dev, the CSP eval breakage). Both are now
> fixed in code; no further dashboard wildcard is required for the exact callback URL.

---

## Phase 5 — UI / UX feedback

### FIX-015 — Next.js dev-tools "Issues" badge (bottom-left)

- **Before:** the Next.js 16 dev indicator showed a floating "Issues" tab in the bottom-left.
- **Change:** `devIndicators: false` in `next.config.js`. Development-only setting.
- **Result:** `APPLIED`. Requires a dev-server restart + hard browser refresh to disappear.

### FIX-016 — No way back to home from the portfolio/blog index

- **Before:** the detail pages already had `← All Projects` / `← All posts`, but the index pages
  (`/portfolio`, `/blog`) had no route back to the homepage.
- **Change:** added a `← Back to home` link at the top of both index pages.
- **Result:** `APPLIED`. Verified rendered in `/portfolio` and `/blog` HTML.

### FIX-017 — Magic-link send failures were silent

- **Before:** if `signInWithOtp` failed (rate limit, provider error, `handle_new_user` trigger
  failure, etc.) the login page showed a generic message and nothing was logged.
- **Change:** the error **message** (never the token/link) is now written to the browser console
  as `[login] signInWithOtp failed: …`.
- **Result:** `APPLIED`. To diagnose a failed sign-in: open DevTools → Console on `/login`.

### Notes from this pass (not code bugs)

- **Turnstile:** `NEXT_PUBLIC_TURNSTILE_SITE_KEY` **is** correctly inlined into the client bundle
  (found in `/_next/static/chunks/_087m3bn._.js`). The "Verification is not configured" message
  came from the pre-restart dev server / cached JS. Hard-refresh required. If the widget still
  errors, the Cloudflare widget's hostname allow-list must include `localhost`.
- **`AGENTS.md` / `CLAUDE.md`:** generated by `next dev`; no runtime effect.
- **Turnstile widget domain / Supabase redirect allow-list** are dashboard settings, not code —
  see the response notes.

---

## Phase 4 — Local development

### FIX-014 — Production security headers broke `http://localhost`

- **Before:** `next.config.js` applied `Strict-Transport-Security` and CSP
  `upgrade-insecure-requests` to **every** response, including `next dev`. On an HTTP dev
  page, `upgrade-insecure-requests` tells the browser to rewrite same-origin asset requests to
  `https://localhost:3000`, which the dev server cannot serve (no TLS). The browser therefore
  fails the page — user-visible as `ERR_CONNECTION_REFUSED` / a broken page — even though the
  server is up and `curl http://localhost:3000/` returns **200** with valid headers.
  Confirmed by inspecting the live response headers before the fix: both
  `Strict-Transport-Security` and `upgrade-insecure-requests` were present in development.
- **Change:** gate HSTS and `upgrade-insecure-requests` behind `process.env.NODE_ENV === "production"`.
  All other hardening headers (nosniff, X-Frame-Options, Referrer-Policy, Permissions-Policy,
  the CSP core) still apply in both environments.
- **Result:** `APPLIED`. Restarted dev server; verified
  `http://localhost:3000/` → **200**, CSS/JS chunks → **200** over HTTP, and `/`, `/login`,
  `/blog`, `/portfolio`, `/contact` all **200**. HSTS + `upgrade-insecure-requests` no longer
  sent in dev.
- **Note:** `next.config.js` is not hot-reloaded — a dev server must be **restarted** after
  changing it.

---

## Phase 3 — Performance

### FIX-013 — Proxy ran a Supabase session check on every public page

- **Before:** the root `proxy.ts` matcher matched almost everything
  (`/((?!_next/static|…).*)`). Public marketing pages are `○` Static / 5-minute ISR and never
  read the session, yet each request still paid a Supabase session validation round-trip —
  adding latency and a `Set-Cookie` risk to responses that should be CDN-cacheable.
- **Change:** scoped the matcher to the contexts that genuinely need a refreshed cookie —
  `matcher: ["/portal/:path*", "/admin/:path*", "/api/:path*"]`. Public pages and static
  assets no longer touch the proxy. The `/auth/callback` route builds its own client.
- **Result:** `APPLIED`. `npm run build` passes (`ƒ Proxy (Middleware)` still registered).
  **Not benchmarked here** (no Lighthouse/network baseline in this environment) — measure with
  Lighthouse before/after on a preview deploy.

> Local-vs-production note: the `⚠ Slow filesystem detected` warning is about `.next/dev` write
> latency on this machine, not about production throughput. See `fixlog.md` notes / chat guidance:
> move the project out of a synced folder (e.g. `Downloads`/OneDrive) to a local path and exclude
> `node_modules`/`.next` from antivirus real-time scanning.

---

## Phase 2 — Public 404 / not-found polish

### FIX-012 — Unmatched URLs rendered a bare 404 (no site chrome)

- **Before:** `app/not-found.tsx` existed and was branded, but `app/layout.tsx` has no
  Header/Footer (they live in `(public)/layout.tsx`). Empirically confirmed with a dev-server
  probe: `GET /definitely-not-a-page` returned a 404 with **0** `<header>`/`<footer>` tags, while
  `notFound()` inside `(public)` (e.g. a missing blog slug) was wrapped in the public layout.
  So typos and stale public links landed users on a dead-end page.
- **Change:** Extracted the 404 body to `components/NotFoundContent.tsx` (layout-agnostic) and
  added per-segment not-found boundaries:
  - `app/not-found.tsx` — unmatched URLs; adds Header + Footer + CookieBanner.
  - `app/(public)/not-found.tsx` — public group; body only (group layout supplies chrome).
  - `app/portal/not-found.tsx` — body only (PortalShell supplies chrome); keeps public
    header/footer out of the portal.
  - `app/admin/not-found.tsx` — body only (admin auth backstop supplies the guard).
  Layout-agnostic body is what prevents a doubled header/footer when `notFound()` bubbles up.
- **Result:** `APPLIED`. Verified by dev probe: unmatched URL now has exactly one `<header>` and
  one `<footer>`; the public-group 404 renders `(public)/not-found.tsx` **inside**
  `(public)/layout.tsx` (one chrome). `npm run build` and `npm run typecheck` pass.

---

## Phase 1 — revised client-first architecture (spec + foundation)

These are the "before you write a migration" artifacts requested in the revised handoff.

### DOC-001 — Schema specification

- **Before:** no schema documentation existed, and the repo contains **no SQL migrations** at all;
  the live schema was only discoverable by reading the TypeScript data layer.
- **Change:** `docs/SCHEMA.md` records the revised client-first model (`clients` with
  `client_type`, `client_users`, four roles, RLS helper functions) **and** the schema actually
  discovered in the live code (`profiles.role` = `founder`/`ceo`, `client_id` /
  `client_organization_id`, `payment_receipts`, etc.), plus a reconciliation plan.
- **Result:** `APPLIED`. Live reconciliation is `NEEDS-DB`.

### DOC-002 — Page specification

- **Before:** page intent was implicit in code only.
- **Change:** `docs/PAGE-SPEC.md` documents the portal/admin route maps, the revised client-detail
  navigation (Overview · Projects · Documents · Reports · Activity) with the consolidated
  Documents tab, individual-vs-business rendering, and the registration/onboarding contract.
- **Result:** `APPLIED`.

### DB-001 — Additive foundation migration

- **Before:** no migration files existed; the client-first model existed only as prose.
- **Change:** `supabase/migrations/0001_client_first_foundation.sql` creates the
  `client_type`/`client_status` enums, `clients`, `client_users`, the role helper functions
  (`is_staff`, `is_super_admin`, `current_client_ids`, `can_access_client`) and RLS on the new
  tables. It is idempotent, namespaced, and **non-destructive** (no renames, no drops, no changes
  to existing tables). A commented DOWN block reverse it.
- **Result:** `APPLIED` as source; **not executed** against a live database — `NEEDS-DB`.

### DB-002 — Introspection script

- **Before:** no way to compare the live schema to the spec.
- **Change:** `supabase/introspection.sql` — read-only queries for tables, columns, enums,
  constraints, RLS, policies, functions, triggers, storage buckets and `has_permission` grants.
- **Result:** `APPLIED`. Run it and feed the output back to finalise phases 0002+.

### FIX-009 — `verify-env` false-failed on legacy anon-key projects

- **Before:** `scripts/verify-env.mjs` hard-required `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`.
  On a project configured with the legacy `NEXT_PUBLIC_SUPABASE_ANON_KEY` (which everything else
  supports), the deployment gate reported a missing variable and failed even though the app was
  correctly configured.
- **Change:** `verify-env` now accepts **either** key and only fails when neither is present.
- **Result:** `APPLIED`. Verified all three cases: anon-only pass, publishable-only pass,
  neither → exit 1.

### FIX-010 — Generated TypeScript build cache was tracked

- **Before:** `tsconfig.tsbuildinfo` was committed, so every typecheck/build dirtied the working
  tree and inflated diffs.
- **Change:** Untracked it (`git rm --cached`) and added `*.tsbuildinfo` to `.gitignore`.
- **Result:** `APPLIED`.

### FIX-011 — `npm run check:env` did not read `.env.local`

- **Before:** `scripts/verify-env.mjs` only inspected `process.env`, so the documented local
  check reported everything missing even with a correct `.env.local`.
- **Change:** Load `.env`/`.env.local` with Next's own `@next/env` (`loadEnvConfig`) before
  validating. CI behaviour is unchanged (already-injected variables take precedence).
- **Result:** `APPLIED`. Verified: with blanks it lists exactly the missing keys; with them
  supplied it prints `Environment check passed`.

### ENV-001 — Local `.env.local` created

- **Before:** only `.env.example` existed; no `.env` / `.env.local`.
- **Change:** Created `.env.local` (gitignored) with `NEXT_PUBLIC_SUPABASE_URL` prefilled to
  `https://aveyovkshhduzpimsgam.supabase.co` and every other variable present with guidance for
  where to obtain it. **No secret values were invented.**
- **Result:** `APPLIED`. Filled with real project values except `TURNSTILE_SECRET_KEY`
  (not supplied). `npm run check:env` now reports only that one missing variable.
- **Live check:** `GET https://aveyovkshhduzpimsgam.supabase.co/auth/v1/settings` with the
  publishable key returned **HTTP 200**, confirming the URL + key are valid. Response:
  `disable_signup: false` (allow new users ON) and `mailer_autoconfirm: false` (confirm email ON)
  — both match the intended auth configuration. `NOTIFICATION_DISPATCH_SECRET` was generated
  locally, not provided by hand.
- **Security note:** secrets were supplied in chat. Rotate the service-role, Resend and DeepSeek
  keys once setup is confirmed, and never commit `.env.local` (verified gitignored).

---

## Phase 0 — P0 authentication (magic-link sign-in)

### FIX-001 — Proxy ignored the legacy `NEXT_PUBLIC_SUPABASE_ANON_KEY`

- **Before:** `lib/supabase/proxy.ts` read `process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!`
  with **no fallback**. `lib/supabase/client.ts`, `server.ts` and `public.ts` all fall back to
  `NEXT_PUBLIC_SUPABASE_ANON_KEY`. On any environment configured with the legacy anon key
  (which `.env.example` explicitly supports), the proxy built a Supabase client with an
  `undefined` key. Depending on the runtime this either 500s every matched request or silently
  fails to refresh/validate the session — exactly the "cookie never lands / portal bounces to
  `/login`" symptom.
- **Change:** Introduced `lib/supabase/env.ts` with one authoritative resolver
  (`NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY ?? NEXT_PUBLIC_SUPABASE_ANON_KEY`) and used it in
  `client.ts`, `server.ts`, `proxy.ts`, `public.ts`, `service.ts`. The proxy now logs and
  degrades gracefully instead of crashing the whole site when auth env is missing.
- **Result:** `APPLIED`. `npm run typecheck` passes.

### FIX-002 — Callback did not guarantee auth cookies were attached to the redirect response

- **Before:** `app/auth/callback/route.ts` called `exchangeCodeForSession(code)` through the
  `cookies()`-based server client, then returned a **separately constructed**
  `NextResponse.redirect(...)`. Whether `cookies().set()` writes land on a manually-built
  redirect response is version-dependent; when they do not, the PKCE exchange succeeds but the
  browser receives no session cookie, so `/portal` immediately redirects to `/login`.
- **Change:** The callback now binds cookie writes **directly to the redirect response**
  (`response.cookies.set(...)` inside `setAll`) and also mirrors them through `cookies()`. Added:
  - handling of Supabase `error` / `error_description` query params,
  - `token_hash` + `type` support via `verifyOtp` (covers custom email templates that link
    straight to the app instead of the Supabase `/verify` endpoint),
  - defensive try/catch so a provider outage produces a safe `/login?error=auth_callback`
    instead of a 500,
  - shared open-redirect-safe `next` sanitizer (`lib/auth/safe-next.ts`).
  - `console.warn` diagnostics that never include tokens/codes/secrets.
- **Result:** `APPLIED`. `npm run typecheck` passes.

### FIX-003 — Login page discarded the callback error

- **Before:** the callback/redirect could send `?error=auth_callback`, but `app/login/page.tsx`
  ignored it, so a failed sign-in looked identical to a fresh login page.
- **Change:** Login page now surfaces `auth_callback` / `auth_config` errors after mount (avoids
  `useSearchParams` Suspense requirements) and reuses the shared `safeNextPath` sanitizer.
- **Result:** `APPLIED`.

### FIX-004 — Sign-out used soft navigation only

- **Before:** `SignOutButton` called `router.replace("/login")` + `router.refresh()`. With
  `@supabase/ssr` cookie storage this can race the proxy and leave a stale server session read.
- **Change:** Sign-out now performs a full-document navigation (`window.location.assign("/login")`)
  after `signOut()`, guaranteeing the proxy re-evaluates cleared cookies.
- **Result:** `APPLIED`.

### FIX-005 — Admin segment had no layout-level authentication backstop

- **Before:** `app/admin/layout.tsx` rendered children with **no auth check**. Each page guards
  itself today, so there is no current exposure, but a single future page that forgets the guard
  would be public.
- **Change:** Added an `authentication`-only guard to the layout (`supabase.auth.getUser()` →
  redirect `/login?next=/admin` when unauthenticated). It deliberately does **not** assert a
  blanket permission, so per-page permissions (e.g. finance-only staff) are not broken.
- **Result:** `APPLIED`.

### FIX-006 — Canonical host in metadata was the apex, not `www`

- **Before:** `lib/seo.ts` set `SITE_URL = "https://meridiansolutions.agency"`. Production
  canonicalises apex → `www` (308), so every canonical/OG/sitemap/JSON-LD URL pointed at a
  redirecting host.
- **Change:** `SITE_URL = "https://www.meridiansolutions.agency"`.
- **Result:** `APPLIED`.

### FIX-007 — Lockfile did not match the pinned Next.js version

- **Before:** `package.json` required `next@16.3.8`; `package-lock.json` still resolved
  `next@16.2.10`. Documented in `README.md` as a known release-candidate gap.
- **Change:** Regenerated `package-lock.json` via `npm install --package-lock-only`
  (now resolves `next@16.3.8`). Dependencies installed and typechecked locally.
- **Result:** `APPLIED`. (7 npm advisories reported — tracked as `OPEN` below.)

### FIX-008 — Local build requires Supabase env

- **Before:** `npm run build` failed at page-data collection for `/blog/[slug]` because
  `createPublicClient()` throws when `NEXT_PUBLIC_SUPABASE_*` is unset.
- **Change:** No source change required (this is correct fail-fast behaviour), but local build
  verification requires a `.env.local`. Documented in `docs/SCHEMA.md` / README steps.
  For this session a throwaway `.env.local` (gitignored) was used to let the build run.
- **Result:** `APPLIED` (documentation). Build verified with placeholder env — see below.

---
