-- REVIEW COPY: imported from V9; not an approved executable migration.
-- See supabase/MIGRATION_REVIEW.md before any database application.
-- ============================================================================
-- 0001_client_first_foundation.sql
-- ============================================================================
-- Additive foundation for the revised client-first model.
--
-- GUARANTEES
--   * Does NOT rename roles, drop columns, or alter existing tables.
--   * Creates only objects that are missing; safe to run more than once.
--   * Enables RLS only on the NEW tables it creates.
--
-- PREREQUISITE
--   Run supabase/introspection.sql first and reconcile against docs/SCHEMA.md.
--   If a `clients` table already exists in another shape, this migration adds the
--   missing columns but does NOT backfill them. Backfill is phase 0002.
--
-- DOWN
--   See the commented block at the bottom of this file. 0001 is fully reversible.
-- ============================================================================

begin;

create extension if not exists pgcrypto;

-- ---------------------------------------------------------------------------
-- Enums
-- ---------------------------------------------------------------------------
do $$
begin
  if not exists (
    select 1 from pg_type t
    join pg_namespace n on n.oid = t.typnamespace
    where n.nspname = 'public' and t.typname = 'client_type'
  ) then
    create type public.client_type as enum ('individual', 'business');
  end if;

  if not exists (
    select 1 from pg_type t
    join pg_namespace n on n.oid = t.typnamespace
    where n.nspname = 'public' and t.typname = 'client_status'
  ) then
    create type public.client_status as enum ('prospect', 'active', 'inactive', 'archived');
  end if;
end $$;

-- ---------------------------------------------------------------------------
-- clients (individual OR business)
-- ---------------------------------------------------------------------------
create table if not exists public.clients (
  id                 uuid primary key default gen_random_uuid(),
  client_type        public.client_type   not null default 'business',
  display_name       text                 not null,
  primary_user_id    uuid references auth.users (id) on delete set null,
  company_name       text,
  contact_name       text,
  email              text,
  phone              text,
  website            text,
  industry           text,
  billing_address    text,
  status             public.client_status not null default 'active',
  account_manager_id uuid references public.profiles (id) on delete set null,
  notes              text,
  created_at         timestamptz          not null default now(),
  updated_at         timestamptz          not null default now()
);

-- Support an already-existing `clients` table with a different shape.
alter table public.clients add column if not exists client_type        public.client_type   not null default 'business';
alter table public.clients add column if not exists display_name       text;
alter table public.clients add column if not exists primary_user_id    uuid;
alter table public.clients add column if not exists company_name       text;
alter table public.clients add column if not exists contact_name       text;
alter table public.clients add column if not exists email              text;
alter table public.clients add column if not exists phone              text;
alter table public.clients add column if not exists website            text;
alter table public.clients add column if not exists industry           text;
alter table public.clients add column if not exists billing_address    text;
alter table public.clients add column if not exists status             public.client_status not null default 'active';
alter table public.clients add column if not exists account_manager_id uuid;
alter table public.clients add column if not exists notes              text;
alter table public.clients add column if not exists created_at         timestamptz          not null default now();
alter table public.clients add column if not exists updated_at         timestamptz          not null default now();

create index if not exists clients_primary_user_id_idx on public.clients (primary_user_id);
create index if not exists clients_status_idx          on public.clients (status);
create index if not exists clients_email_lower_idx     on public.clients (lower(email));

-- ---------------------------------------------------------------------------
-- client_users (multiple authorised contacts per client)
-- ---------------------------------------------------------------------------
create table if not exists public.client_users (
  id         uuid primary key default gen_random_uuid(),
  client_id  uuid not null references public.clients (id) on delete cascade,
  user_id    uuid not null references auth.users (id)     on delete cascade,
  is_primary boolean not null default false,
  created_at timestamptz not null default now(),
  unique (client_id, user_id)
);

create index if not exists client_users_user_id_idx   on public.client_users (user_id);
create index if not exists client_users_client_id_idx on public.client_users (client_id);

-- ---------------------------------------------------------------------------
-- Role helpers — recognise BOTH the revised and the legacy vocabularies
-- ---------------------------------------------------------------------------
create or replace function public.current_role()
returns text
language sql
stable
security definer
set search_path = public, auth
as $$
  select lower(coalesce((select p.role::text from public.profiles p where p.id = auth.uid()), ''));
$$;

create or replace function public.is_staff()
returns boolean
language sql
stable
security definer
set search_path = public, auth
as $$
  select public.current_role() in ('super_admin', 'admin', 'staff', 'founder', 'ceo');
$$;

create or replace function public.is_super_admin()
returns boolean
language sql
stable
security definer
set search_path = public, auth
as $$
  select public.current_role() in ('super_admin', 'founder');
$$;

create or replace function public.current_client_ids()
returns setof uuid
language sql
stable
security definer
set search_path = public, auth
as $$
  select c.id
  from public.clients c
  where c.primary_user_id = auth.uid()
  union
  select cu.client_id
  from public.client_users cu
  where cu.user_id = auth.uid();
$$;

create or replace function public.can_access_client(p_client_id uuid)
returns boolean
language sql
stable
security definer
set search_path = public, auth
as $$
  select public.is_staff()
      or exists (select 1 from public.current_client_ids() cid where cid = p_client_id);
$$;

grant execute on function public.current_role()             to anon, authenticated;
grant execute on function public.is_staff()                 to anon, authenticated;
grant execute on function public.is_super_admin()           to anon, authenticated;
grant execute on function public.current_client_ids()       to anon, authenticated;
grant execute on function public.can_access_client(uuid)    to anon, authenticated;

-- ---------------------------------------------------------------------------
-- updated_at maintenance for clients (namespaced to avoid clobbering any
-- existing generic trigger function)
-- ---------------------------------------------------------------------------
create or replace function public.set_clients_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists clients_set_updated_at on public.clients;
create trigger clients_set_updated_at
  before update on public.clients
  for each row execute function public.set_clients_updated_at();

-- ---------------------------------------------------------------------------
-- RLS on the new tables only
-- ---------------------------------------------------------------------------
alter table public.clients      enable row level security;
alter table public.client_users enable row level security;

drop policy if exists clients_select on public.clients;
create policy clients_select on public.clients
  for select to authenticated
  using (public.is_staff() or public.can_access_client(id));

drop policy if exists clients_insert on public.clients;
create policy clients_insert on public.clients
  for insert to authenticated
  with check (public.is_staff());

drop policy if exists clients_update on public.clients;
create policy clients_update on public.clients
  for update to authenticated
  using (public.is_staff())
  with check (public.is_staff());

drop policy if exists clients_delete on public.clients;
create policy clients_delete on public.clients
  for delete to authenticated
  using (public.is_super_admin());

drop policy if exists client_users_select on public.client_users;
create policy client_users_select on public.client_users
  for select to authenticated
  using (public.is_staff() or user_id = auth.uid());

drop policy if exists client_users_manage on public.client_users;
create policy client_users_manage on public.client_users
  for all to authenticated
  using (public.is_staff())
  with check (public.is_staff());

commit;

-- ============================================================================
-- DOWN (run manually to reverse 0001)
-- ============================================================================
-- begin;
-- drop policy if exists client_users_manage on public.client_users;
-- drop policy if exists client_users_select on public.client_users;
-- drop policy if exists clients_delete       on public.clients;
-- drop policy if exists clients_update       on public.clients;
-- drop policy if exists clients_insert       on public.clients;
-- drop policy if exists clients_select       on public.clients;
-- drop trigger if exists clients_set_updated_at on public.clients;
-- drop function if exists public.set_clients_updated_at();
-- drop function if exists public.can_access_client(uuid);
-- drop function if exists public.current_client_ids();
-- drop function if exists public.is_super_admin();
-- drop function if exists public.is_staff();
-- drop function if exists public.current_role();
-- drop table if exists public.client_users;
-- drop table if exists public.clients;
-- drop type if exists public.client_status;
-- drop type if exists public.client_type;
-- commit;
