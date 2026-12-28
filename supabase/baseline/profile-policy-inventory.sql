-- Read-only investigation of the observed 42P17 profile-update failure.
-- No business rows, credentials, function bodies or trigger arguments.
begin transaction read only;

select pg_catalog.jsonb_build_object(
  'policies', (
    select coalesce(pg_catalog.jsonb_agg(pg_catalog.to_jsonb(inventory)), '[]'::jsonb)
    from (
      select policyname, permissive, roles, cmd, qual, with_check
      from pg_catalog.pg_policies
      where schemaname = 'public' and tablename = 'profiles'
      order by policyname
    ) inventory
  ),
  'helpers', (
    select coalesce(pg_catalog.jsonb_agg(pg_catalog.to_jsonb(inventory)), '[]'::jsonb)
    from (
      select p.proname, pg_catalog.pg_get_function_identity_arguments(p.oid) as arguments,
        p.prosecdef as security_definer,
        exists (select 1 from unnest(p.proconfig) setting where setting like 'search_path=%') as has_explicit_search_path,
        pg_catalog.pg_get_userbyid(p.proowner) as owner
      from pg_catalog.pg_proc p
      join pg_catalog.pg_namespace n on n.oid = p.pronamespace
      where n.nspname = 'public' and p.proname in (
        'is_founder', 'is_ceo', 'is_admin', 'is_lead', 'is_staff', 'is_client',
        'is_contractor', 'has_permission'
      )
      order by p.proname
    ) inventory
  )
) as profile_policy_inventory;

rollback;
