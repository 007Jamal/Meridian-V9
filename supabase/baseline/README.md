# Database baseline recovery

The existing Supabase project must be preserved. This directory records schema evidence before migrations are authored against it.

Run `node scripts/capture-database-api-baseline.mjs` from the repository root using the existing Supabase bindings. It requests only PostgREST metadata and stores sanitized entity/column and RPC names in `api-schema.json`. It excludes rows, keys, project URLs, descriptions, defaults and examples. Review this metadata before committing it.

OpenAPI does not establish RLS, indexes, foreign keys, grants, triggers or function bodies. Capture those separately with an authorized schema-only database export or the read-only catalog queries in `catalog-inventory.sql`. Do not substitute a service-role API key for a database password. Review any export for credential literals before adding source. Import existing Edge Function source, storage configuration and job definitions through the project's authorized management route.

No migration is applied by these tools. Exact migrations follow reconciliation of this baseline with the Implementation Blueprint.
