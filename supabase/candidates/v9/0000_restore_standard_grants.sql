-- REVIEW COPY: imported from V9; not an approved executable migration.
-- See supabase/MIGRATION_REVIEW.md before any database application.
-- ============================================================================
-- 0000_restore_standard_grants.sql
-- ============================================================================
-- PROBLEM — verified live against project aveyovkshhduzpimsgam:
--
--   GET /rest/v1/<table> with the SERVICE ROLE key:
--       profiles, projects, invoices, notifications, blog_posts,
--       portfolio_projects, services, inquiries, documents, media_files,
--       milestones, project_tasks, payments  -> 403 permission denied
--
--   GET /rest/v1/<table> with the ANON (publishable) key:
--       services / testimonials / team_profiles -> 401 permission denied for table ...
--       blog_posts -> 401 permission denied for function has_permission
--       (portfolio_projects and faqs returned 200)
--
--   Consequences in the app:
--       * Service-role routes fail: contact submissions, notification dispatch,
--         admin AI settings/alerts.
--       * Public blog renders empty (the blog_posts query errors).
--       * Admin content pages error on services/testimonials/team_profiles.
--
-- CAUSE
--   Objects in `public` were created without the standard Supabase default
--   privileges, so anon / authenticated / service_role were never GRANTed
--   access. RLS still restricts *which rows* are visible; these GRANTs only
--   restore the ability to reach the objects at all.
--
-- ACTION
--   Run once in the Supabase SQL editor (Dashboard -> SQL Editor).
--   Review first. This mirrors Supabase's standard default privileges.
-- ============================================================================

begin;

-- Schema access
grant usage on schema public to anon, authenticated, service_role;

-- Existing objects
grant all on all tables    in schema public to anon, authenticated, service_role;
grant all on all routines  in schema public to anon, authenticated, service_role;
grant all on all sequences in schema public to anon, authenticated, service_role;

-- Future objects created by this (migration) role
alter default privileges in schema public grant all on tables    to anon, authenticated, service_role;
alter default privileges in schema public grant all on routines  to anon, authenticated, service_role;
alter default privileges in schema public grant all on sequences to anon, authenticated, service_role;

commit;

-- ============================================================================
-- SECURITY NOTE (read before relying on this)
-- ============================================================================
-- `grant all on all routines` re-enables EXECUTE on every public function,
-- including SECURITY DEFINER helpers such as public.has_permission(text) and
-- public.is_founder(). This is required because RLS policies call them — a
-- policy that calls a function the querying role cannot execute fails with
-- 42501, which is exactly the blog_posts failure above.
--
-- Supabase's default template grants these anyway. Before launch, audit every
-- SECURITY DEFINER function in `public` and confirm it only reads auth.uid()/
-- profiles (safe) and does not perform privileged writes from arguments.
--
--   select p.proname, p.prosecdef,
--          pg_get_function_identity_arguments(p.oid) as args
--   from pg_proc p join pg_namespace n on n.oid = p.pronamespace
--   where n.nspname = 'public' and p.prosecdef
--   order by 1;
-- ============================================================================


-- ============================================================================
-- AFTER THE GRANTS: make yourself the super admin
-- ============================================================================
-- This codebase's admin checks use the legacy role labels (lib/admin-core.ts):
--     founder -> full access (super admin)
--     ceo     -> admin
-- Everyone else needs rows in role_permissions / permission_grants.
--
-- Replace the email, then run. This creates the profile row if the
-- handle_new_user trigger did not, and sets the role.
-- ============================================================================
-- insert into public.profiles (id, email, full_name, role)
-- select u.id, u.email, split_part(u.email, '@', 1), 'founder'
-- from auth.users u
-- where u.email = 'ibrahimbhadmus1234@gmail.com'
-- on conflict (id) do update set role = 'founder';

-- Verify:
-- select u.email, p.role
-- from auth.users u left join public.profiles p on p.id = u.id
-- order by u.created_at;
