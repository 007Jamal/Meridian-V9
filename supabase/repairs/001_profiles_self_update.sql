-- Targeted repair for the user-supplied profiles_self_update policy.
-- Run the complete file in Supabase SQL Editor as the default postgres role.
-- No profile rows, table grants, existing helpers or SELECT policies are changed.
-- Ordinary authenticated writes allow full_name/username only; updated_at is
-- stamped by the database. Trusted backend/owner operations keep existing rights.
begin;
set local search_path = pg_catalog, public;
set local lock_timeout = '5s';
set local statement_timeout = '30s';
lock table public.profiles in share row exclusive mode;

do $preflight$
declare
  v_policy record;
  v_check text;
  v_original text := $observed$(((id = ( SELECT auth.uid() AS uid)) AND (role = ( SELECT p.role
   FROM profiles p
  WHERE (p.id = ( SELECT auth.uid() AS uid))))) OR is_founder())$observed$;
  v_repaired text := '((id = ( SELECT auth.uid() AS uid)) OR is_founder())';
  v_name text;
  v_oid oid;
  v_guard oid := pg_catalog.to_regprocedure('public.meridian_guard_profile_update()');
begin
  if current_user <> 'postgres' then
    raise exception 'Run this repair as the project postgres SQL Editor role.';
  end if;
  if not exists (
    select 1 from pg_catalog.pg_class c join pg_catalog.pg_roles r on r.rolname = current_user
    where c.oid = 'public.profiles'::regclass and c.relrowsecurity
      and (r.rolsuper or r.rolbypassrls or (c.relowner = r.oid and not c.relforcerowsecurity))
  ) then
    raise exception 'Expected RLS-enabled profiles and a trusted owner able to inspect it.';
  end if;
  if (select count(*) from pg_catalog.pg_attribute
      where attrelid = 'public.profiles'::regclass and not attisdropped
        and attname in ('id','role','full_name','username','updated_at','employment_status','suspended_at')) <> 7 then
    raise exception 'Profile columns differ from the reviewed baseline.';
  end if;
  select * into v_policy from pg_catalog.pg_policy
    where polrelid = 'public.profiles'::regclass and polname = 'profiles_self_update';
  if not found or v_policy.polcmd <> 'w' or not v_policy.polpermissive
      or v_policy.polroles <> array[(select oid from pg_catalog.pg_roles where rolname = 'authenticated')] then
    raise exception 'The profile update policy differs from the reviewed baseline.';
  end if;
  v_check := pg_catalog.regexp_replace(pg_catalog.pg_get_expr(v_policy.polwithcheck, v_policy.polrelid), '[[:space:]]', '', 'g');
  if v_check is null or v_check not in (
    pg_catalog.regexp_replace(v_original, '[[:space:]]', '', 'g'),
    pg_catalog.regexp_replace(v_repaired, '[[:space:]]', '', 'g')
  ) then
    raise exception 'The profile policy changed since inventory; no repair applied.';
  end if;
  if not exists (
    select 1 from pg_catalog.pg_proc p join pg_catalog.pg_roles r on r.oid = p.proowner
    where p.oid = pg_catalog.to_regprocedure('public.is_founder()') and p.prosecdef
      and r.rolname = 'postgres' and exists (
        select 1 from pg_catalog.unnest(p.proconfig) setting where setting like 'search_path=%'
      )
  ) then
    raise exception 'The existing authority helper differs from the supplied inventory.';
  end if;
  foreach v_name in array array['meridian_profile_actor_active', 'meridian_guard_profile_update'] loop
    v_oid := pg_catalog.to_regprocedure('public.' || v_name || '()');
    if v_oid is not null and (
      pg_catalog.obj_description(v_oid, 'pg_proc') is distinct from 'Meridian profile-update repair v1'
      or (select pg_catalog.pg_get_userbyid(proowner) from pg_catalog.pg_proc where oid = v_oid) <> current_user
    ) then
      raise exception 'A repair function name is already used by an unrecognized object.';
    end if;
  end loop;
  if exists (
    select 1 from pg_catalog.pg_trigger
    where tgrelid = 'public.profiles'::regclass
      and tgname in ('meridian_profile_update_before', 'meridian_profile_update_after')
      and (v_guard is null or tgfoid <> v_guard or tgisinternal)
  ) then
    raise exception 'A repair trigger name is already used by an unrecognized object.';
  end if;
end;
$preflight$;

create or replace function public.meridian_profile_actor_active()
returns boolean
language sql stable security definer
set search_path = ''
set row_security = off
as $function$
  select exists (
    select 1 from public.profiles p
    where p.id = auth.uid() and p.employment_status::text = 'active' and p.suspended_at is null
      and p.role::text in ('super_admin','admin','staff','client','founder','ceo','lead','contractor')
  );
$function$;
comment on function public.meridian_profile_actor_active() is 'Meridian profile-update repair v1';
revoke all on function public.meridian_profile_actor_active() from public, anon;
grant execute on function public.meridian_profile_actor_active() to authenticated;

create or replace function public.meridian_guard_profile_update()
returns trigger
language plpgsql security invoker
set search_path = ''
as $function$
begin
  if tg_table_schema <> 'public' or tg_table_name <> 'profiles' or tg_op <> 'UPDATE' then
    raise exception using errcode = '0A000', message = 'This guard applies only to profile updates.';
  end if;
  -- Use the actual database execution role, never user-controlled metadata or a
  -- request setting. Existing trusted owner/backend SQL retains its privileges.
  if current_user not in ('authenticated', 'anon') then return new; end if;
  if current_user = 'anon' or auth.uid() is null then
    raise exception using errcode = '42501', message = 'Profile update is not permitted.';
  end if;
  if not public.meridian_profile_actor_active() then
    raise exception using errcode = '42501', message = 'Account access is unavailable.';
  end if;
  if (pg_catalog.to_jsonb(new) - array['full_name','username','updated_at'])
      is distinct from (pg_catalog.to_jsonb(old) - array['full_name','username','updated_at']) then
    raise exception using errcode = '42501', message = 'Protected account fields require an authorized administrative operation.';
  end if;
  if tg_when = 'BEFORE' then
    if new.full_name is distinct from old.full_name then
      new.full_name := nullif(pg_catalog.btrim(new.full_name), '');
    end if;
    if new.username is distinct from old.username then new.username := pg_catalog.btrim(new.username); end if;
    new.updated_at := pg_catalog.clock_timestamp();
  end if;
  if new.full_name is distinct from old.full_name and new.full_name is not null and (
      pg_catalog.char_length(new.full_name) > 200 or new.full_name ~ '[[:cntrl:]]'
      or new.full_name <> pg_catalog.btrim(new.full_name)
  ) then
    raise exception using errcode = '22023', message = 'The profile name is invalid.';
  end if;
  if new.username is distinct from old.username and (
      new.username is null or new.username !~ '^[A-Za-z0-9][A-Za-z0-9_.-]{2,63}$'
  ) then
    raise exception using errcode = '22023', message = 'The username is invalid.';
  end if;
  return new;
end;
$function$;
comment on function public.meridian_guard_profile_update() is 'Meridian profile-update repair v1';
revoke all on function public.meridian_guard_profile_update() from public, anon, authenticated;

create or replace trigger meridian_profile_update_before
before update on public.profiles
for each row execute function public.meridian_guard_profile_update();
create or replace trigger meridian_profile_update_after
after update on public.profiles
for each row execute function public.meridian_guard_profile_update();

-- The OLD/NEW guards replace the recursive role comparison. Keep the existing
-- USING expression, SELECT policy, table grants and authority helpers unchanged.
alter policy profiles_self_update on public.profiles
  with check ((id = (select auth.uid())) or public.is_founder());

commit;
