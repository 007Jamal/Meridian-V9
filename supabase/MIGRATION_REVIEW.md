# Imported V9 migration review

Neither imported SQL file was applied during workspace reconciliation. They are retained under `candidates/v9/`, outside the executable migration directory. Their original contents remain in V9 commit `fe07fbf`.

## 0000 restore grants

The script grants ALL on every public table, routine and sequence to `anon`, `authenticated` and `service_role`, and changes future default privileges. The recovered API advertises privileged business RPCs including invoice issuing and payment settlement whose bodies remain unavailable. Table RLS alone does not establish whether all exposed routines authorize callers. This broad grant is not equivalent to the narrow SELECT repair already verified on eight tables.

Recover table/RLS/function grants and definitions first. Plan separate minimum grants for public published reads, authenticated scoped operations and backend jobs. Do not blanket-enable anonymous execution of unaudited business routines.

## 0001 client foundation

- It runs `ALTER TABLE ... ADD COLUMN` against an existing `clients` table and enables its RLS, despite claiming not to alter existing tables.
- It replaces `public.is_staff()`, an existing live RPC. Existing policies/callers and helper semantics must be recovered before replacement.
- Its staff predicate grants every staff member broad client-table read/write and membership management. V9's specified staff role is restricted to assigned operational work. This requires scoped policies and negative assignment tests.
- `current_client_ids()` does not check profile suspension/account state or client status.
- Compatibility `ADD COLUMN` operations do not add all the foreign keys or NOT NULL constraints present on a newly created table. Existing-table and new-table behavior therefore differ.
- Existing `proposals.client_id` points to `profiles.id` in the recovered API; the target model points to `clients.id`. This requires an explicit mapping/backfill and cannot be changed by repointing the application query.
- The imported script does not repair the confirmed recursive `profiles` UPDATE policy.

The chosen application roles are `super_admin`, `admin`, `staff`, `client`, with legacy aliases supported in application checks. This does not rename persisted roles, reassign accounts or establish live SQL policies. Preserve existing records while staging a tested additive reconciliation and backfill.
