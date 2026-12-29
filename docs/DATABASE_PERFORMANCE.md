# Database performance worklist

This document records application query shapes for later measurement. It is not a production index migration. The recovered `supabase/baseline/api-schema.json` describes API entities and RPC signatures but does not contain indexes, constraints or query plans. The current live access check uses zero-row PostgREST reads and cannot establish index definitions or RLS query cost.

## Query shapes to measure

| Priority | Current application query | Candidate evidence to collect |
| --- | --- | --- |
| Queue | `notification_deliveries`: `status = pending`, `attempt_count < 5`, order by `created_at ASC`, bounded limit | Existing index definitions; pending queue size and age; `EXPLAIN (ANALYZE, BUFFERS)` for empty, normal and backlog cases; claim contention with concurrent workers |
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

## Current boundary

No index migration or production SQL was authored from this inventory. Durable job scheduling, stale-processing recovery, and staging load-test baselines remain open work. The standalone database URL is configured, but the current environment does not include `psql` or a Node PostgreSQL driver; the verified check is limited to zero-row Supabase API reads.
