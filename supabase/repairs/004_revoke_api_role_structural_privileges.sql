-- Remove unnecessary table-structure privileges from Supabase API roles.
-- Evidence: the user-supplied table_privileges export showed, in public,
-- anon=44, authenticated=86, and service_role=88 tables with each of
-- REFERENCES, TRIGGER, and TRUNCATE. No storage privileges are changed.
-- This preserves SELECT/INSERT/UPDATE/DELETE grants and every RLS policy.
-- Run as postgres in the Supabase SQL Editor after reviewing this file.
begin;
set local lock_timeout = '5s';
set local statement_timeout = '30s';

do $preflight$
declare
  v_role text;
  v_privilege text;
  v_actual bigint;
  v_expected bigint;
  v_all_baseline boolean := true;
  v_all_clean boolean := true;
begin
  if current_user <> 'postgres' then
    raise exception 'Run this repair as the project postgres SQL Editor role.';
  end if;

  if exists (
    select 1 from (values ('anon'), ('authenticated'), ('service_role')) as expected(name)
    where not exists (select 1 from pg_catalog.pg_roles r where r.rolname = expected.name)
  ) then
    raise exception 'An expected Supabase API role is missing; no repair applied.';
  end if;

  -- Fail closed if the current grants have drifted from the exact uploaded
  -- inventory. Re-running after a successful repair is intentionally allowed.
  for v_role, v_expected in
    select * from (values ('anon', 44::bigint), ('authenticated', 86::bigint), ('service_role', 88::bigint)) as expected(name, count)
  loop
    foreach v_privilege in array array['REFERENCES', 'TRIGGER', 'TRUNCATE'] loop
      select count(distinct table_name) into v_actual
      from information_schema.table_privileges
      where table_schema = 'public' and grantee = v_role and privilege_type = v_privilege;
      if v_actual <> v_expected then v_all_baseline := false; end if;
      if v_actual <> 0 then v_all_clean := false; end if;
    end loop;
  end loop;

  if not v_all_baseline and not v_all_clean then
    raise exception 'Public table structural grants differ from the supplied baseline; no repair applied.';
  end if;
end;
$preflight$;

revoke references, trigger, truncate on all tables in schema public
  from anon, authenticated, service_role;

do $verify$
begin
  if exists (
    select 1
    from pg_catalog.pg_class c
    join pg_catalog.pg_namespace n on n.oid = c.relnamespace
    cross join (values ('anon'), ('authenticated'), ('service_role')) as expected(name)
    where n.nspname = 'public' and c.relkind in ('r','p','v','m','f')
      and (
        pg_catalog.has_table_privilege(expected.name, c.oid, 'REFERENCES')
        or pg_catalog.has_table_privilege(expected.name, c.oid, 'TRIGGER')
        or pg_catalog.has_table_privilege(expected.name, c.oid, 'TRUNCATE')
      )
  ) then
    raise exception 'Structural privileges remain through another grant path; transaction rolled back.';
  end if;
end;
$verify$;

commit;
