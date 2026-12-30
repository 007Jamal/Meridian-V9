-- Read-only follow-up for public routes denied by the current anonymous probes.
-- Returns only policy definitions on the seven affected relations plus the
-- has_permission(text) function metadata/body. Review the function body for
-- credential literals before sharing the result.
begin transaction read only;

select pg_catalog.jsonb_pretty(pg_catalog.jsonb_build_object(
  'policies', (
    select coalesce(pg_catalog.jsonb_agg(pg_catalog.jsonb_build_object(
      'table', p.tablename,
      'policy', p.policyname,
      'roles', p.roles,
      'command', p.cmd,
      'permissive', p.permissive,
      'using', p.qual,
      'with_check', p.with_check
    ) order by p.tablename, p.policyname), '[]'::jsonb)
    from pg_catalog.pg_policies p
    where p.schemaname = 'public'
      and p.tablename in (
        'blog_posts', 'services', 'team_profiles', 'testimonials',
        'seo_redirects', 'payment_receipts', 'bookings'
      )
  ),
  'has_permission_function', (
    select pg_catalog.jsonb_build_object(
      'signature', pg_catalog.pg_get_function_identity_arguments(p.oid),
      'owner', r.rolname,
      'security_definer', p.prosecdef,
      'search_path', (
        select coalesce(pg_catalog.string_agg(
          s.setconfig_item, ', ' order by s.ordinality
        ), '')
        from unnest(coalesce(p.proconfig, array[]::text[])) with ordinality as s(setconfig_item, ordinality)
        where s.setconfig_item like 'search_path=%'
      ),
      'execute', jsonb_build_object(
        'anon', pg_catalog.has_function_privilege('anon', p.oid, 'EXECUTE'),
        'authenticated', pg_catalog.has_function_privilege('authenticated', p.oid, 'EXECUTE'),
        'service_role', pg_catalog.has_function_privilege('service_role', p.oid, 'EXECUTE')
      ),
      'definition', pg_catalog.pg_get_functiondef(p.oid)
    )
    from pg_catalog.pg_proc p
    join pg_catalog.pg_namespace n on n.oid = p.pronamespace
    join pg_catalog.pg_roles r on r.oid = p.proowner
    where n.nspname = 'public'
      and p.oid = pg_catalog.to_regprocedure('public.has_permission(text)')
  )
)) as public_read_policy_details;

rollback;
