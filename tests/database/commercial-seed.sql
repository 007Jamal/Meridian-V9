-- This file runs only inside the test runner's newly created isolated database.
alter table public.audit_log drop constraint if exists fixture_reject_commercial_audit;
truncate public.client_commercial_responses, public.consent_records, public.audit_log,
  public.agreements, public.proposals, public.client_organization_members,
  public.client_organizations, public.profiles, public.documents, public.media_files cascade;
insert into public.profiles (id, role, employment_status, suspended_at) values
  ('00000000-0000-4000-8000-000000000001', 'client', 'active', null),
  ('00000000-0000-4000-8000-000000000002', 'client', 'active', null),
  ('00000000-0000-4000-8000-000000000003', 'client', 'active', null),
  ('00000000-0000-4000-8000-000000000004', 'client', 'active', null),
  ('00000000-0000-4000-8000-000000000005', 'staff', 'active', null),
  ('00000000-0000-4000-8000-000000000006', 'client', 'inactive', null),
  ('00000000-0000-4000-8000-000000000007', 'client', 'active', now());
insert into public.client_organizations (id, status) values
  ('00000000-0000-4000-8000-000000000100', 'active'),
  ('00000000-0000-4000-8000-000000000101', 'inactive');
insert into public.client_organization_members (organization_id, profile_id) values
  ('00000000-0000-4000-8000-000000000100', '00000000-0000-4000-8000-000000000003'),
  ('00000000-0000-4000-8000-000000000100', '00000000-0000-4000-8000-000000000004'),
  ('00000000-0000-4000-8000-000000000101', '00000000-0000-4000-8000-000000000003');
insert into public.proposals (id, client_id, organization_id, proposal_number, title, scope, total_amount, status, issued_at, expires_at) values
  ('00000000-0000-4000-8000-000000000200', '00000000-0000-4000-8000-000000000001', null, 'TEST-P-200', 'Individual proposal', 'Reviewed scope', 1000.00, 'issued', now(), now() + interval '1 day'),
  ('00000000-0000-4000-8000-000000000201', '00000000-0000-4000-8000-000000000001', '00000000-0000-4000-8000-000000000100', 'TEST-P-201', 'Organization proposal', 'Organization scope', 2000.00, 'issued', now(), null),
  ('00000000-0000-4000-8000-000000000202', '00000000-0000-4000-8000-000000000001', null, 'TEST-P-202', 'Internal draft', 'Private draft scope', 100.00, 'draft', null, null),
  ('00000000-0000-4000-8000-000000000203', '00000000-0000-4000-8000-000000000001', null, 'TEST-P-203', 'Expired proposal', 'Old scope', 100.00, 'issued', now() - interval '3 days', now() - interval '1 day'),
  ('00000000-0000-4000-8000-000000000204', '00000000-0000-4000-8000-000000000006', null, 'TEST-P-204', 'Inactive owner', 'Scope', 100.00, 'issued', now(), null),
  ('00000000-0000-4000-8000-000000000205', '00000000-0000-4000-8000-000000000007', null, 'TEST-P-205', 'Suspended owner', 'Scope', 100.00, 'issued', now(), null),
  ('00000000-0000-4000-8000-000000000206', null, '00000000-0000-4000-8000-000000000101', 'TEST-P-206', 'Inactive organization', 'Scope', 100.00, 'issued', now(), null),
  ('00000000-0000-4000-8000-000000000207', '00000000-0000-4000-8000-000000000001', null, 'TEST-P-207', 'Internal revision', 'Private revised scope', 100.00, 'internal_review', now(), null);
insert into public.media_files(id) values ('00000000-0000-4000-8000-000000000400');
insert into public.documents(id) values ('00000000-0000-4000-8000-000000000401');
insert into public.agreements (id, client_id, agreement_number, title, version_label, document_file_id, status, issued_at) values
  ('00000000-0000-4000-8000-000000000300', '00000000-0000-4000-8000-000000000001', 'TEST-A-300', 'Agreement', 'v1.0', '00000000-0000-4000-8000-000000000400', 'issued', now()),
  ('00000000-0000-4000-8000-000000000301', '00000000-0000-4000-8000-000000000001', 'TEST-A-301', 'Missing document', 'v1.0', null, 'issued', now()),
  ('00000000-0000-4000-8000-000000000302', '00000000-0000-4000-8000-000000000001', 'TEST-A-302', 'Document reference', 'v2.0', '00000000-0000-4000-8000-000000000401', 'issued', now());
