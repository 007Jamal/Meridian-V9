-- Isolated fixture for the user-supplied profile policies. Never run on Supabase.
create role anon nologin;
create role authenticated nologin;
create role service_role nologin bypassrls;
create schema auth;
create function auth.uid() returns uuid language sql stable as $$
  select nullif(current_setting('request.jwt.claim.sub', true), '')::uuid;
$$;
grant usage on schema auth to authenticated, anon;
create table public.profiles (
  id uuid primary key, username text not null unique, email text not null,
  full_name text, role text not null, department_id uuid,
  relationship_type text not null default 'client',
  employment_status text not null default 'active',
  is_acting_ceo boolean not null default false, suspended_at timestamptz,
  referred_by uuid, created_at timestamptz not null default '2001-01-01Z',
  updated_at timestamptz not null default '2001-01-01Z'
);
alter table public.profiles enable row level security;
create function public.is_founder() returns boolean language sql stable security definer
set search_path = '' as $$
  select exists (select 1 from public.profiles where id = auth.uid() and role = 'founder');
$$;
create function public.has_permission(p_permission text) returns boolean language sql stable security definer
set search_path = '' as $$
  select p_permission = 'staff.view' and exists (
    select 1 from public.profiles where id = auth.uid() and role = 'staff'
  );
$$;
grant usage on schema public to authenticated, anon, service_role;
revoke all on public.profiles from public, anon, authenticated, service_role;
grant select, update on public.profiles to authenticated;
grant select on public.profiles to service_role;
