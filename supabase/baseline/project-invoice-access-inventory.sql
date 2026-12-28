-- Read-only catalog inventory. Run as postgres in Supabase SQL Editor.
-- Returns grants/policies/trigger metadata only, never business or user rows.
with target_tables as (
  select c.oid, c.relname, c.relrowsecurity, c.relforcerowsecurity
  from pg_catalog.pg_class c join pg_catalog.pg_namespace n on n.oid = c.relnamespace
  where n.nspname = 'public' and c.relkind in ('r','p')
    and c.relname in ('projects','project_members','milestones','project_tasks',
      'invoices','invoice_items','payments','payment_receipts',
      'client_organizations','client_organization_members','inquiries','proposals')
), target_roles as (
  select oid, rolname from pg_catalog.pg_roles where rolname in ('anon','authenticated','service_role')
), policy_helpers as (
  select distinct p.oid
  from pg_catalog.pg_policy pol
  join target_tables t on t.oid = pol.polrelid
  join pg_catalog.pg_depend d on d.classid = 'pg_catalog.pg_policy'::regclass and d.objid = pol.oid
    and d.refclassid = 'pg_catalog.pg_proc'::regclass
  join pg_catalog.pg_proc p on p.oid = d.refobjid
  join pg_catalog.pg_namespace n on n.oid = p.pronamespace and n.nspname = 'public'
)
select jsonb_build_object(
  'tables', (select jsonb_agg(jsonb_build_object('table',t.relname,'rls',t.relrowsecurity,
    'force_rls',t.relforcerowsecurity,'role',r.rolname,
    'select',has_table_privilege(r.oid,t.oid,'SELECT'),
    'insert',has_table_privilege(r.oid,t.oid,'INSERT'),
    'update',has_table_privilege(r.oid,t.oid,'UPDATE'),
    'delete',has_table_privilege(r.oid,t.oid,'DELETE')) order by t.relname,r.rolname)
    from target_tables t cross join target_roles r),
  'column_access', (select jsonb_agg(jsonb_build_object('table',t.relname,'column',a.attname,'role',r.rolname,
    'select',has_column_privilege(r.oid,t.oid,a.attnum,'SELECT'),
    'insert',has_column_privilege(r.oid,t.oid,a.attnum,'INSERT'),
    'update',has_column_privilege(r.oid,t.oid,a.attnum,'UPDATE')) order by t.relname,r.rolname,a.attnum)
    from target_tables t cross join target_roles r join pg_catalog.pg_attribute a on a.attrelid=t.oid and a.attnum>0 and not a.attisdropped
    where t.relname in ('projects','invoices')),
  'policies', (select jsonb_agg(to_jsonb(p) order by p.tablename,p.policyname)
    from pg_catalog.pg_policies p join target_tables t on t.relname=p.tablename where p.schemaname='public'),
  'policy_helpers', (select jsonb_agg(jsonb_build_object('function',p.oid::regprocedure::text,
    'owner',pg_get_userbyid(p.proowner),'security_definer',p.prosecdef,'settings',p.proconfig,
    'authenticated_execute',has_function_privilege('authenticated',p.oid,'EXECUTE')) order by p.oid::regprocedure::text)
    from policy_helpers h join pg_catalog.pg_proc p on p.oid=h.oid),
  'triggers', (select jsonb_agg(jsonb_build_object('table',t.relname,'trigger',g.tgname,
    'enabled',g.tgenabled,'function',g.tgfoid::regprocedure::text,'type',g.tgtype) order by t.relname,g.tgname)
    from target_tables t join pg_catalog.pg_trigger g on g.tgrelid=t.oid where not g.tgisinternal)
) as project_invoice_access_inventory;
