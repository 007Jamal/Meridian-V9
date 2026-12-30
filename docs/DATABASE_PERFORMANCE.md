# Database performance worklist

This document records application query shapes for later measurement. It is not a production index migration. The recovered `supabase/baseline/api-schema.json` describes API entities and RPC signatures but does not contain indexes, constraints or query plans. The current live access check uses zero-row PostgREST reads and cannot establish index definitions or RLS query cost.

## Query shapes to measure

| Priority | Current application query | Candidate evidence to collect |
| --- | --- | --- |
| Queue | `notification_deliveries`: `status = pending`, `attempt_count < 5`, attempt-count/`last_attempt_at` retry cutoff, order by `created_at ASC`, bounded limit | Existing index definitions; pending queue size and age; `EXPLAIN (ANALYZE, BUFFERS)` for empty, normal and backlog cases; claim contention with concurrent workers |
| Conversation | `messages`: one `conversation_id`, `message_type = message`, order by `created_at DESC, id DESC`, bounded page | Message count distribution by conversation; current composite indexes; first and later page plans under membership RLS |
| Client project list | `projects`: authorized `client_id` or organization IDs, order by `created_at DESC, id DESC`, bounded page | Separate individual and organization plans, RLS policy/helper cost, row counts and pagination plans |
| Admin project list | `projects`: order by `updated_at DESC, id DESC`, bounded page | Sort vs index scan on representative staging volume and the existing index set |
| Admin invoices | `invoices`: order by `created_at DESC` and `id`, bounded page; detail reads by primary key | Existing indexes and query plan at expected invoice volume; exact count endpoints measured separately |
| Grant authorization/list | `permission_grants`: subject, requested permission set, global scope and `revoked_at IS NULL`; Admin grant list is newest-first | Function definitions for permission helpers, existing indexes, selectivity of active grants and RLS cost |

These are observed filters and sort orders in the current source. They are not proof that a composite or partial index is needed: primary keys, foreign-key constraints, policy helpers and existing indexes may already cover them.

## Safe sequence

1. Obtain a schema-only index/constraint export through an authorized SQL connection. Do not infer indexes from PostgREST OpenAPI or service-role read success.
2. Reproduce the exact query with representative staging data and the same role/RLS context. Capture `EXPLAIN (ANALYZE, BUFFERS)` and timings without exporting customer data.
3. Add only indexes shown to improve those plans. Check write overhead and duplicate or overlapping indexes before applying a migration.
4. Re-run correctness/RLS coverage and compare p50/p95 query latency, buffer reads, lock waits and write latency on staging.
5. Run route-level load tests after the workflow contracts stabilize. Include concurrent notification claims and authenticated project/message/invoice reads; keep provider traffic mocked.
6. Evaluate application scaling and any separate load balancer after measured bottlenecks. Keep job workers independently bounded and observable; a load balancer does not solve slow queries, retry safety or queue recovery.

## Local baseline

`npm run perf:local` runs bounded, loopback-only GET requests against the production build at `127.0.0.1:3102`. It defaults to 80 requests, concurrency 4, and the public routes `/`, `/about`, `/services` and `/portfolio`. Use `MERIDIAN_LOAD_REQUESTS` (1–500), `MERIDIAN_LOAD_CONCURRENCY` (1–10) and `MERIDIAN_LOAD_ORIGIN` to adjust the local run; the script rejects non-loopback hosts. It makes no writes.

The first local run completed 80/80 requests with HTTP 200 in 3.175 seconds (25.19 requests/second). Per-route p95 was 276–365 ms. This is a single machine/build smoke baseline; it does not measure browser rendering, authentication, database/RLS, external providers, staging capacity or production traffic.

The latest local run used the current production build on 2026-12-29: 80/80 HTTP 200 in 1.233 seconds (64.87 requests/second) at concurrency 4. Per-route p95 was `/` 87 ms, `/about` 80 ms, `/services` 52 ms and `/portfolio` 107 ms. These measurements are a repeatable local sample, not a controlled regression comparison; they do not establish end-user navigation latency or staging/production capacity.

A higher-concurrency local sample completed 500/500 HTTP 200 requests at concurrency 10 in 13.873 seconds (36.04 requests/second). Per-route p95 was `/` 563 ms, `/about` 432 ms, `/services` 438 ms and `/portfolio` 780 ms. This is still one machine and a public-page GET smoke test. It does not demonstrate authenticated throughput, database/RLS capacity, third-party provider behavior, staging or production capacity.

## Current boundary

No index migration or production SQL was authored from this inventory. Host scheduler configuration, provider idempotency and staging load-test baselines remain open. The notification worker now marks claims older than 10 minutes for manual review without automatic resend. A user-local Node PostgreSQL driver is installed outside the app dependencies, but direct connections to the configured Supabase pooler were refused on ports 5432 and 6543. Supabase API zero-row reads still succeed; they do not expose the index catalog, function bodies or execution plans needed to justify production index changes. A `psql` binary is not installed because the guest's system package lists are read-only.
