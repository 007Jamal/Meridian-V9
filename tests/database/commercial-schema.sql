-- Minimal isolated test fixture derived from recovered column metadata.
-- This is NOT an export of the deployed schema. Never apply it to Supabase.
create role anon nologin;
create role authenticated nologin;
create schema auth;
create function auth.uid() returns uuid language sql stable as $$
  select nullif(current_setting('request.jwt.claim.sub', true), '')::uuid;
$$;
grant usage on schema auth to anon, authenticated;

create table public.profiles (
  id uuid primary key, role text not null, department_id uuid,
  employment_status text not null default 'active', suspended_at timestamptz
);
create table public.client_organizations (id uuid primary key, status text not null default 'active');
create table public.client_organization_members (
  organization_id uuid references public.client_organizations(id), profile_id uuid references public.profiles(id),
  primary key (organization_id, profile_id)
);
create table public.proposals (
  id uuid primary key, client_id uuid references public.profiles(id), organization_id uuid references public.client_organizations(id),
  project_id uuid, inquiry_id uuid, proposal_number text not null, title text not null,
  summary text, scope text, deliverables jsonb not null default '[]', exclusions jsonb not null default '[]',
  currency text not null default 'NGN', total_amount numeric(12,2), validity_days integer,
  expires_at timestamptz, status text not null default 'draft', client_response_note text,
  approved_by uuid, approved_at timestamptz, issued_at timestamptz,
  created_at timestamptz not null default now(), updated_at timestamptz not null default now()
);
create table public.agreements (
  id uuid primary key, client_id uuid references public.profiles(id), organization_id uuid references public.client_organizations(id),
  project_id uuid, proposal_id uuid references public.proposals(id), agreement_number text not null,
  title text not null, version_label text not null, document_file_id uuid,
  status text not null default 'draft', issued_at timestamptz, accepted_by uuid, accepted_at timestamptz,
  declined_at timestamptz, created_at timestamptz not null default now(), updated_at timestamptz not null default now()
);
create table public.documents (id uuid primary key);
create table public.media_files (id uuid primary key);
create table public.consent_records (
  id uuid primary key, profile_id uuid references public.profiles(id), agreement_id uuid references public.agreements(id),
  project_id uuid, consent_type text not null, granted boolean not null, document_type text,
  document_version text, purpose text, method text, metadata jsonb not null, granted_at timestamptz,
  created_at timestamptz not null default now()
);
create table public.audit_log (
  id uuid primary key, actor_id uuid, actor_role text, actor_department_id uuid, action text not null,
  action_type text, target_table text, target_id uuid, before_state jsonb, after_state jsonb,
  reason text, summary text, metadata jsonb, created_at timestamptz not null default now()
);
alter table public.profiles enable row level security;
alter table public.proposals enable row level security;
alter table public.agreements enable row level security;
create policy own_profile on public.profiles for select to authenticated using (id = auth.uid());
create policy legacy_individual_proposals on public.proposals for select to authenticated using (client_id = auth.uid());
create policy legacy_individual_agreements on public.agreements for select to authenticated using (client_id = auth.uid());
grant usage on schema public to anon, authenticated;
revoke all on all tables in schema public from anon, authenticated;
grant select on public.profiles, public.proposals, public.agreements to authenticated;
