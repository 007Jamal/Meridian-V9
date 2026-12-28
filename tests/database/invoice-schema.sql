-- Representative offline fixture; never execute this file on Supabase.
create role anon nologin;
create role authenticated nologin;
create role service_role nologin bypassrls;
create schema auth;
create function auth.uid() returns uuid language sql stable as $$select nullif(current_setting('request.jwt.claim.sub',true),'')::uuid$$;
grant usage on schema auth,public to authenticated,anon,service_role;
create table public.profiles(id uuid primary key,role text,employment_status text,suspended_at timestamptz);
create table public.client_organizations(id uuid primary key,status text);
create table public.client_organization_members(organization_id uuid,profile_id uuid,primary key(organization_id,profile_id));
create table public.projects(id uuid primary key,client_id uuid,organization_id uuid,title text,internal_status_explanation text);
create table public.invoices(
 id uuid primary key,client_id uuid,client_organization_id uuid,invoice_number text,description text,
 amount numeric(20,2),subtotal numeric(20,2),discount_amount numeric(20,2) default 0,tax_amount numeric(20,2) default 0,total_amount numeric(20,2),
 currency text default 'NGN',status text default 'issued',due_date date,issued_at timestamptz default '2026-01-01Z',paid_at timestamptz,
 notes text,payment_mode text default 'full',billing_name text default 'Fixture client',billing_email text,billing_address text,
 document_id uuid,project_id uuid,created_at timestamptz default '2026-01-01Z',updated_at timestamptz default '2026-01-01Z',voided_at timestamptz);
create table public.invoice_items(id uuid primary key,invoice_id uuid,description text,quantity numeric,unit_price numeric,tax_amount numeric,line_total numeric,created_at timestamptz default '2026-01-01Z');
create table public.payments(id uuid primary key,invoice_id uuid,amount numeric(20,2),currency text default 'NGN',status text,paid_at timestamptz,created_at timestamptz default '2026-01-01Z',provider_reference text,metadata jsonb);
create table public.payment_receipts(id uuid primary key,invoice_id uuid,receipt_number text,amount numeric,currency text default 'NGN',status text default 'issued',issued_at timestamptz,document_id uuid,metadata jsonb);
create table public.milestones(id uuid primary key,project_id uuid,title text,client_facing_title text,payment_amount numeric,payment_percentage numeric,payment_due_date date,payment_status text default 'unpaid',order_index integer default 0,client_visible boolean default false,payment_required boolean default true);
create function public.has_permission(p_permission text) returns boolean language sql stable security definer set search_path='' as $$select exists(select 1 from public.profiles where id=auth.uid() and role='staff' and p_permission='finance.manage')$$;
create function public.is_founder() returns boolean language sql stable security definer set search_path='' as $$select exists(select 1 from public.profiles where id=auth.uid() and role='founder')$$;
-- Membership helpers are test stubs, not recovered production definitions. The
-- new invoice gateway never calls or changes these existing project helpers.
create function public.is_project_member(uuid) returns boolean language sql stable security definer set search_path='' as $$select false$$;
create function public.is_project_client(p_id uuid) returns boolean language sql stable security definer set search_path='' as $$select exists(select 1 from public.projects where id=p_id and client_id=auth.uid())$$;
alter table public.profiles enable row level security;
alter table public.invoices enable row level security;
alter table public.projects enable row level security;
alter table public.invoice_items enable row level security;
alter table public.payments enable row level security;
alter table public.payment_receipts enable row level security;
alter table public.milestones enable row level security;
alter table public.client_organizations enable row level security;
alter table public.client_organization_members enable row level security;
grant select on public.invoices,public.projects to service_role;
grant select on public.projects to authenticated;
grant update(title) on public.projects to authenticated;
