-- Follow-up to the successful profile policy repair: permit contact edits only.
-- Run the complete file as postgres in the Meridian Supabase SQL Editor.
begin;
set local search_path = pg_catalog, public;
set local lock_timeout = '5s';
set local statement_timeout = '30s';
lock table public.profiles in share row exclusive mode;

do $preflight$
declare
  v_guard oid := pg_catalog.to_regprocedure('public.meridian_guard_profile_update()');
  v_expected text := '((id=(SELECTauth.uid()ASuid))ORis_founder())';
begin
  if current_user <> 'postgres' then
    raise exception 'Run the complete script as postgres.';
  end if;
  if not exists (select 1 from pg_catalog.pg_class
      where oid = 'public.profiles'::regclass and relrowsecurity) then
    raise exception 'Profile RLS must be enabled.';
  end if;
  if not exists (select 1 from pg_catalog.pg_policy
      where polrelid = 'public.profiles'::regclass and polname = 'profiles_self_update'
        and polcmd = 'w' and polpermissive
        and polroles = array[(select oid from pg_catalog.pg_roles where rolname = 'authenticated')]
        and pg_catalog.regexp_replace(pg_catalog.pg_get_expr(polqual, polrelid), '[[:space:]]', '', 'g') = v_expected
        and pg_catalog.regexp_replace(pg_catalog.pg_get_expr(polwithcheck, polrelid), '[[:space:]]', '', 'g') = v_expected
  ) then
    raise exception 'Apply the reviewed profile policy repair first; policy differs.';
  end if;
  if not exists (select 1 from pg_catalog.pg_proc
      where oid = v_guard and not prosecdef
        and pg_catalog.pg_get_userbyid(proowner) = 'postgres'
        and pg_catalog.obj_description(oid, 'pg_proc') = 'Meridian profile-update repair v1')
      or (select count(*) from pg_catalog.pg_trigger
        where tgrelid = 'public.profiles'::regclass and tgfoid = v_guard
          and not tgisinternal and tgenabled in ('O','A') and tgqual is null
          and ((tgname = 'meridian_profile_update_before' and tgtype = 19)
            or (tgname = 'meridian_profile_update_after' and tgtype = 17))) <> 2 then
    raise exception 'The reviewed profile guards must be installed and enabled first.';
  end if;
end;
$preflight$;

grant update (full_name, username) on table public.profiles to authenticated;
commit;
