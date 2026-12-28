-- Additive client invoice read API. Run the WHOLE file as postgres in SQL Editor.
-- No business records, table privileges, existing helpers or policies change.
begin;
set local search_path = pg_catalog, public;
set local lock_timeout = '5s';
set local statement_timeout = '30s';

do $preflight$
declare
  v_table text;
  v_oid oid;
  v_required record;
begin
  if current_user <> 'postgres' then raise exception 'Run this script as postgres.'; end if;
  foreach v_table in array array['profiles','invoices','invoice_items','payments','payment_receipts',
    'projects','milestones','client_organizations','client_organization_members'] loop
    v_oid := pg_catalog.to_regclass('public.' || v_table);
    if v_oid is null or not pg_catalog.has_table_privilege(current_user, v_oid, 'SELECT')
      or not exists (select 1 from pg_catalog.pg_class c join pg_catalog.pg_roles r on r.rolname=current_user
        where c.oid=v_oid and (r.rolsuper or r.rolbypassrls or (c.relowner=r.oid and not c.relforcerowsecurity))) then
      raise exception 'Expected a readable table with trusted owner access: %', v_table;
    end if;
  end loop;
  for v_required in select key as table_name,pg_catalog.jsonb_array_elements_text(value) as column_name
    from pg_catalog.jsonb_each($columns${
      "profiles":["id","role","employment_status","suspended_at"],
      "invoices":["id","client_id","client_organization_id","invoice_number","description","amount","subtotal","discount_amount","tax_amount","total_amount","currency","status","due_date","issued_at","paid_at","notes","payment_mode","billing_name","billing_email","billing_address","document_id","project_id"],
      "invoice_items":["id","invoice_id","description","quantity","unit_price","tax_amount","line_total","created_at"],
      "payments":["id","invoice_id","amount","currency","status","paid_at","created_at"],
      "payment_receipts":["id","invoice_id","receipt_number","amount","currency","status","issued_at","document_id"],
      "projects":["id","client_id","organization_id","title"],
      "milestones":["id","project_id","title","client_facing_title","payment_amount","payment_percentage","payment_due_date","payment_status","order_index","client_visible","payment_required"],
      "client_organizations":["id","status"],"client_organization_members":["organization_id","profile_id"]
    }$columns$::jsonb) loop
    if not exists(select 1 from pg_catalog.pg_attribute where attrelid=pg_catalog.to_regclass('public.'||v_required.table_name)
        and attname=v_required.column_name and not attisdropped) then
      raise exception 'Invoice schema differs from reviewed metadata: %.%',v_required.table_name,v_required.column_name;
    end if;
  end loop;
  if exists(select 1 from (values ('invoices','amount'),('invoices','total_amount'),('payments','amount')) required(table_name,column_name)
      join pg_catalog.pg_attribute a on a.attrelid=pg_catalog.to_regclass('public.'||required.table_name) and a.attname=required.column_name
      where a.atttypid<>'numeric'::regtype) then
    raise exception 'Invoice and payment totals must use exact numeric columns.';
  end if;
  v_oid := pg_catalog.to_regprocedure('public.meridian_client_invoices(uuid,integer)');
  if exists (select 1 from pg_catalog.pg_proc p join pg_catalog.pg_namespace n on n.oid=p.pronamespace
      where n.nspname='public' and p.proname='meridian_client_invoices' and (
        p.oid is distinct from v_oid or pg_catalog.pg_get_userbyid(p.proowner) <> current_user
        or pg_catalog.obj_description(p.oid,'pg_proc') is distinct from 'Meridian client invoice read API v1')) then
    raise exception 'The invoice API name belongs to an unrecognized function.';
  end if;
end;
$preflight$;

create or replace function public.meridian_client_invoices(p_id uuid default null, p_page integer default 1)
returns jsonb language plpgsql stable security definer
set search_path = '' set row_security = off set timezone = 'UTC'
as $function$
declare
  v_actor uuid := auth.uid();
  v_orgs uuid[];
  v_invoice public.invoices%rowtype;
  v_rows jsonb;
  v_project jsonb := null;
  v_project_id uuid;
  v_items jsonb;
  v_payments jsonb;
  v_receipts jsonb;
  v_milestones jsonb := '[]'::jsonb;
  v_paid numeric;
  v_total numeric;
begin
  if v_actor is null or not exists (select 1 from public.profiles p
      where p.id=v_actor and p.employment_status::text='active' and p.suspended_at is null
        and p.role::text in ('super_admin','admin','staff','client','founder','ceo','lead','contractor')) then
    raise exception using errcode='42501', message='Account access is unavailable.';
  end if;
  if p_page is null or p_page < 1 or p_page > 10000 then
    raise exception using errcode='22023', message='Invalid invoice page.';
  end if;
  select coalesce(pg_catalog.array_agg(distinct m.organization_id),array[]::uuid[]) into v_orgs
    from public.client_organization_members m join public.client_organizations o on o.id=m.organization_id
    where m.profile_id=v_actor and o.status::text='active';

  if p_id is null then
    select coalesce(pg_catalog.jsonb_agg(pg_catalog.to_jsonb(q) order by q.issued_at desc,q.id desc),'[]'::jsonb) into v_rows from (
      select i.id,i.invoice_number,i.description,i.amount::text,i.total_amount::text,
        i.currency,i.status,i.due_date,i.issued_at,i.paid_at
      from public.invoices i where i.issued_at is not null and pg_catalog.lower(pg_catalog.btrim(i.status::text)) not in ('draft','pending_approval')
        and ((i.client_organization_id is null and i.client_id=v_actor) or i.client_organization_id=any(v_orgs))
      order by i.issued_at desc,i.id desc limit 26 offset ((p_page-1)*25)
    ) q;
    return pg_catalog.jsonb_build_object('invoices',coalesce((select pg_catalog.jsonb_agg(e.value order by e.ordinality)
      from pg_catalog.jsonb_array_elements(v_rows) with ordinality e where e.ordinality<=25),'[]'::jsonb),
      'has_more',pg_catalog.jsonb_array_length(v_rows)>25,'page',p_page);
  end if;

  select i.* into v_invoice from public.invoices i where i.id=p_id
    and i.issued_at is not null and pg_catalog.lower(pg_catalog.btrim(i.status::text)) not in ('draft','pending_approval')
    and ((i.client_organization_id is null and i.client_id=v_actor) or i.client_organization_id=any(v_orgs));
  if not found then return pg_catalog.jsonb_build_object('invoice',null); end if;

  -- Only return a linked project's public billing context if this actor also
  -- owns that project. Never expose its assignments or internal explanations.
  select p.id,pg_catalog.jsonb_build_object('id',p.id,'title',p.title) into v_project_id,v_project
    from public.projects p where p.id=v_invoice.project_id
      and ((p.organization_id is null and p.client_id=v_actor) or p.organization_id=any(v_orgs));

  select coalesce(pg_catalog.jsonb_agg(pg_catalog.to_jsonb(q) order by q.created_at,q.id),'[]'::jsonb) into v_items from (
    select x.id,x.description,x.quantity::text,x.unit_price::text,x.tax_amount::text,x.line_total::text,x.created_at
      from public.invoice_items x where x.invoice_id=p_id order by x.created_at,x.id limit 201
  ) q;
  select coalesce(pg_catalog.jsonb_agg(pg_catalog.to_jsonb(q) order by q.created_at desc,q.id desc),'[]'::jsonb) into v_payments from (
    select p.id,p.amount::text,p.currency,p.status,p.paid_at,p.created_at from public.payments p
      where p.invoice_id=p_id order by p.created_at desc,p.id desc limit 201
  ) q;
  select coalesce(pg_catalog.jsonb_agg(pg_catalog.to_jsonb(q) order by q.issued_at desc,q.id desc),'[]'::jsonb) into v_receipts from (
    select r.id,r.receipt_number,r.amount::text,r.currency,r.status,r.issued_at,r.document_id
      from public.payment_receipts r where r.invoice_id=p_id and r.issued_at is not null
        and pg_catalog.lower(pg_catalog.btrim(r.status::text)) not in ('draft','pending_approval')
      order by r.issued_at desc,r.id desc limit 201
  ) q;
  if v_invoice.payment_mode::text='milestone' and v_project_id is not null then
    select coalesce(pg_catalog.jsonb_agg(pg_catalog.to_jsonb(q) order by q.order_index,q.id),'[]'::jsonb) into v_milestones from (
      select m.id,coalesce(m.client_facing_title,m.title) as title,m.payment_amount::text,m.payment_percentage::text,
        m.payment_due_date,m.payment_status,m.order_index from public.milestones m
      where m.project_id=v_project_id and m.client_visible and m.payment_required order by m.order_index,m.id limit 201
    ) q;
  end if;
  if greatest(pg_catalog.jsonb_array_length(v_items),pg_catalog.jsonb_array_length(v_payments),
      pg_catalog.jsonb_array_length(v_receipts),pg_catalog.jsonb_array_length(v_milestones))>200 then
    raise exception using errcode='54000', message='Invoice history requires a larger document view.';
  end if;
  if exists (select 1 from public.payments p where p.invoice_id=p_id and p.status::text='successful'
      and (p.currency is distinct from v_invoice.currency or p.amount is null or p.amount<0)) then
    raise exception using errcode='23514', message='Invoice payment totals could not be verified.';
  end if;
  select coalesce(sum(p.amount),0) into v_paid from public.payments p where p.invoice_id=p_id and p.status::text='successful';
  v_total := coalesce(v_invoice.total_amount,v_invoice.amount);
  if v_total is null or v_total<0 then raise exception using errcode='23514',message='Invoice total could not be verified.'; end if;
  return pg_catalog.jsonb_build_object('invoice',pg_catalog.jsonb_build_object(
    'id',v_invoice.id,'invoice_number',v_invoice.invoice_number,'description',v_invoice.description,
    'amount',v_invoice.amount::text,'subtotal',v_invoice.subtotal::text,'discount_amount',v_invoice.discount_amount::text,
    'tax_amount',v_invoice.tax_amount::text,'total_amount',v_total::text,'currency',v_invoice.currency,
    'status',v_invoice.status,'due_date',v_invoice.due_date,'issued_at',v_invoice.issued_at,'paid_at',v_invoice.paid_at,
    'notes',v_invoice.notes,'payment_mode',v_invoice.payment_mode,'billing_name',v_invoice.billing_name,
    'billing_email',v_invoice.billing_email,'billing_address',v_invoice.billing_address,'document_id',v_invoice.document_id),
    'items',v_items,'payments',v_payments,'receipts',v_receipts,'project',v_project,'milestones',v_milestones,
    'paid_total',v_paid::text,'balance_due',greatest(v_total-v_paid,0)::text);
end;
$function$;
comment on function public.meridian_client_invoices(uuid,integer) is 'Meridian client invoice read API v1';
revoke all on function public.meridian_client_invoices(uuid,integer) from public,anon,authenticated,service_role;
grant execute on function public.meridian_client_invoices(uuid,integer) to authenticated;
notify pgrst, 'reload schema';
commit;
