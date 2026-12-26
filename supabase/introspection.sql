-- ============================================================================
-- Meridian Solutions — schema introspection (READ-ONLY)
-- ============================================================================
-- The repository contains no migrations; the live schema exists only in Supabase.
-- Run this in the Supabase SQL editor and keep the output. It is used to reconcile
-- the live database against docs/SCHEMA.md before applying any migration.
--
-- This script performs no writes.
-- ============================================================================

-- 1. Base tables in public
select table_name
from information_schema.tables
where table_schema = 'public' and table_type = 'BASE TABLE'
order by table_name;

-- 2. Every column
select table_name, ordinal_position, column_name, data_type, udt_name,
       is_nullable, column_default
from information_schema.columns
where table_schema = 'public'
order by table_name, ordinal_position;

-- 3. Enum types and their values
select t.typname as enum_name, e.enumlabel as enum_value, e.enumsortorder
from pg_type t
join pg_enum e on t.oid = e.enumtypid
join pg_namespace n on n.oid = t.typnamespace
where n.nspname = 'public'
order by t.typname, e.enumsortorder;

-- 4. Constraints (PK / FK / UNIQUE / CHECK)
select conrelid::regclass as table_name, conname, contype,
       pg_get_constraintdef(oid) as definition
from pg_constraint
where connamespace = 'public'::regnamespace
order by 1, 2;

-- 5. RLS enablement
select c.relname as table_name,
       c.relrowsecurity as rls_enabled,
       c.relforcerowsecurity as rls_forced
from pg_class c
join pg_namespace n on n.oid = c.relnamespace
where n.nspname = 'public' and c.relkind = 'r'
order by 1;

-- 6. Policies
select schemaname, tablename, policyname, permissive, roles, cmd, qual, with_check
from pg_policies
where schemaname = 'public'
order by tablename, policyname;

-- 7. Functions (including SECURITY DEFINER flag)
select p.proname,
       pg_get_function_identity_arguments(p.oid) as args,
       p.prosecdef as security_definer,
       p.provolatile as volatility,
       pg_get_functiondef(p.oid) as definition
from pg_proc p
join pg_namespace n on n.oid = p.pronamespace
where n.nspname = 'public'
order by p.proname;

-- 8. Triggers (auth + public) — critical for signup integrity
select event_object_schema, event_object_table, trigger_name,
       action_timing, event_manipulation, action_statement
from information_schema.triggers
where event_object_schema in ('auth', 'public')
order by event_object_schema, event_object_table, trigger_name;

-- 9. Storage buckets
select id, name, public, file_size_limit, allowed_mime_types
from storage.buckets
order by name;

-- 10. Grants on the permission helper
select grantee, privilege_type
from information_schema.routine_privileges
where routine_schema = 'public' and routine_name = 'has_permission';

-- 11. Row counts — uncomment and extend once table names are known
-- select 'profiles' as t, count(*) from public.profiles
-- union all select 'clients', count(*) from public.clients;
