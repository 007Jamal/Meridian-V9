-- Read-only access diagnosis for Supabase SQL Editor.
-- Returns one JSON result. No customer rows, passwords, function bodies,
-- trigger arguments, webhook headers or credential values are selected.
begin transaction read only;

select pg_catalog.jsonb_pretty(pg_catalog.jsonb_build_object(
  'roles', (
    select coalesce(pg_catalog.jsonb_agg(pg_catalog.jsonb_build_object(
      'name', r.rolname, 'can_login', r.rolcanlogin, 'bypass_rls', r.rolbypassrls
    ) order by r.rolname), '[]'::jsonb)
    from pg_catalog.pg_roles r where r.rolname in ('anon', 'authenticated', 'service_role', 'authenticator')
  ),
  'public_schema_access', (
    select coalesce(pg_catalog.jsonb_agg(pg_catalog.jsonb_build_object(
      'role', r.rolname,
      'usage', pg_catalog.has_schema_privilege(r.oid, n.oid, 'USAGE'),
      'create', pg_catalog.has_schema_privilege(r.oid, n.oid, 'CREATE')
    ) order by r.rolname), '[]'::jsonb)
    from pg_catalog.pg_roles r cross join pg_catalog.pg_namespace n
    where n.nspname = 'public' and r.rolname in ('anon', 'authenticated', 'service_role')
  ),
  'public_table_access', (
    select coalesce(pg_catalog.jsonb_agg(pg_catalog.jsonb_build_object(
      'table', c.relname, 'role', r.rolname,
      'select', pg_catalog.has_table_privilege(r.oid, c.oid, 'SELECT'),
      'insert', pg_catalog.has_table_privilege(r.oid, c.oid, 'INSERT'),
      'update', pg_catalog.has_table_privilege(r.oid, c.oid, 'UPDATE'),
      'delete', pg_catalog.has_table_privilege(r.oid, c.oid, 'DELETE'),
      'rls_enabled', c.relrowsecurity, 'rls_forced', c.relforcerowsecurity
    ) order by c.relname, r.rolname), '[]'::jsonb)
    from pg_catalog.pg_class c join pg_catalog.pg_namespace n on n.oid = c.relnamespace
    cross join pg_catalog.pg_roles r
    where n.nspname = 'public' and c.relkind in ('r', 'p', 'v', 'm') and r.rolname in ('anon', 'authenticated', 'service_role')
  ),
  'policy_inventory', (
    select coalesce(pg_catalog.jsonb_agg(pg_catalog.jsonb_build_object(
      'table', p.tablename, 'policy', p.policyname, 'roles', p.roles, 'command', p.cmd, 'permissive', p.permissive
    ) order by p.tablename, p.policyname), '[]'::jsonb)
    from pg_catalog.pg_policies p where p.schemaname = 'public'
  )
)) as access_inventory;

rollback;
