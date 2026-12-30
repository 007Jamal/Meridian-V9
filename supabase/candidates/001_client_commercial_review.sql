-- UNAPPLIED CANDIDATE. Reconcile existing policies, constraints and triggers
-- against the baseline before promoting this delta to a numbered migration.
-- This file adds functions and response history. It does not replace tables,
-- grant clients direct business writes or modify existing policies.
begin;

create table public.client_commercial_responses (
  id uuid primary key default pg_catalog.gen_random_uuid(),
  proposal_id uuid references public.proposals(id) on delete restrict,
  agreement_id uuid references public.agreements(id) on delete restrict,
  actor_id uuid not null references public.profiles(id) on delete restrict,
  action text not null check (action in ('accept_proposal', 'decline_proposal', 'request_proposal_changes', 'accept_agreement', 'decline_agreement', 'request_agreement_revision')),
  result_status text not null,
  version_token text not null check (version_token ~ '^[0-9a-f]{64}$'),
  note text check (pg_catalog.length(note) <= 4000),
  document_snapshot jsonb not null,
  consent_id uuid references public.consent_records(id) on delete restrict,
  created_at timestamptz not null default pg_catalog.clock_timestamp(),
  check ((proposal_id is null) <> (agreement_id is null))
);
create unique index client_commercial_response_proposal_retry on public.client_commercial_responses (proposal_id, actor_id, version_token, action) where proposal_id is not null;
create unique index client_commercial_response_agreement_retry on public.client_commercial_responses (agreement_id, actor_id, version_token, action) where agreement_id is not null;
alter table public.client_commercial_responses enable row level security;
revoke all on public.client_commercial_responses from public, anon, authenticated;
grant select on public.client_commercial_responses to authenticated;
create function public._meridian_client_owns_commercial(p_proposal uuid, p_agreement uuid)
returns boolean language sql stable security definer set search_path = '' as $$
  select pg_catalog.num_nonnulls(p_proposal, p_agreement) = 1 and exists (
    select 1 from public.profiles actor where actor.id = auth.uid() and actor.employment_status = 'active' and actor.suspended_at is null and (
      exists (select 1 from public.proposals p where p.id = p_proposal and p.issued_at is not null and p.status in ('issued', 'accepted', 'changes_requested', 'declined', 'expired', 'withdrawn') and (
        (p.organization_id is null and p.client_id = actor.id) or exists (
          select 1 from public.client_organization_members m join public.client_organizations o on o.id = m.organization_id
          where m.organization_id = p.organization_id and m.profile_id = actor.id and o.status = 'active'
        )
      )) or exists (select 1 from public.agreements a where a.id = p_agreement and a.issued_at is not null and a.status in ('issued', 'questions', 'accepted', 'declined', 'expired', 'superseded') and (
        (a.organization_id is null and a.client_id = actor.id) or exists (
          select 1 from public.client_organization_members m join public.client_organizations o on o.id = m.organization_id
          where m.organization_id = a.organization_id and m.profile_id = actor.id and o.status = 'active'
        )
      ))
    )
  );
$$;
revoke all on function public._meridian_client_owns_commercial(uuid, uuid) from public, anon;
grant execute on function public._meridian_client_owns_commercial(uuid, uuid) to authenticated;
create policy client_commercial_response_own_read on public.client_commercial_responses for select to authenticated using (
  actor_id = auth.uid() and public._meridian_client_owns_commercial(proposal_id, agreement_id)
);

-- Pure projection. Never include internal approvals, assignments or comments in
-- the client document. Money is emitted as decimal text, preserving precision.
create function public._meridian_commercial_document(p_kind text, p_row jsonb)
returns jsonb language sql immutable set search_path = '' as $$
  select case p_kind
    when 'proposal' then pg_catalog.jsonb_build_object(
      'id', p_row->'id', 'kind', 'proposal', 'number', p_row->'proposal_number',
      'title', p_row->'title', 'summary', p_row->'summary', 'scope', p_row->'scope',
      'deliverables', p_row->'deliverables', 'exclusions', p_row->'exclusions',
      'amount', p_row->>'total_amount', 'currency', p_row->'currency',
      'status', p_row->'status', 'issued_at', p_row->'issued_at',
      'expires_at', p_row->'expires_at', 'updated_at', p_row->'updated_at'
    )
    when 'agreement' then pg_catalog.jsonb_build_object(
      'id', p_row->'id', 'kind', 'agreement', 'number', p_row->'agreement_number',
      'title', p_row->'title', 'version_label', p_row->'version_label',
      'document_reference', p_row->'document_file_id', 'document_link', p_row->'_document_link', 'status', p_row->'status',
      'issued_at', p_row->'issued_at', 'updated_at', p_row->'updated_at'
    )
  end;
$$;
revoke all on function public._meridian_commercial_document(text, jsonb) from public, anon, authenticated;

-- A single transaction performs authorization, stale-version checking, response,
-- acceptance evidence and audit. SECURITY DEFINER is intentional and bounded by
-- explicit actor/tenant checks below. No dynamic SQL or caller-supplied owners.
create function public.meridian_client_commercial(
  p_kind text,
  p_id uuid,
  p_action text default null,
  p_version text default null,
  p_note text default null,
  p_accept boolean default false
)
returns jsonb language plpgsql security definer set search_path = '' set timezone = 'UTC' as $$
declare
  v_actor uuid := auth.uid();
  v_profile public.profiles%rowtype;
  v_row jsonb;
  v_after jsonb;
  v_document jsonb;
  v_version text;
  v_organization uuid;
  v_next text;
  v_note text := nullif(pg_catalog.regexp_replace(p_note, '^[[:space:]]+|[[:space:]]+$', '', 'g'), '');
  v_now timestamptz;
  v_response_id uuid := pg_catalog.gen_random_uuid();
  v_consent_id uuid;
  v_existing public.client_commercial_responses%rowtype;
  v_actions jsonb := '[]'::jsonb;
  v_history jsonb;
  v_link jsonb;
  v_is_document boolean;
  v_is_media boolean;
begin
  if v_actor is null then raise exception using errcode = '42501', message = 'Record unavailable.'; end if;
  select * into v_profile from public.profiles where id = v_actor and employment_status = 'active' and suspended_at is null for share;
  if not found then raise exception using errcode = '42501', message = 'Record unavailable.'; end if;
  if p_kind not in ('proposal', 'agreement') or p_kind is null or p_id is null then
    raise exception using errcode = '22023', message = 'Unsupported commercial record.';
  end if;
  if pg_catalog.length(v_note) > 4000 then raise exception using errcode = '22023', message = 'Response note is too long.'; end if;

  if p_kind = 'proposal' then
    if p_action is null then select pg_catalog.to_jsonb(p) into v_row from public.proposals p where p.id = p_id;
    else select pg_catalog.to_jsonb(p) into v_row from public.proposals p where p.id = p_id for update; end if;
  else
    if p_action is null then select pg_catalog.to_jsonb(a) into v_row from public.agreements a where a.id = p_id;
    else select pg_catalog.to_jsonb(a) into v_row from public.agreements a where a.id = p_id for update; end if;
  end if;
  if v_row is null then raise exception using errcode = '42501', message = 'Record unavailable.'; end if;

  v_organization := (v_row->>'organization_id')::uuid;
  if v_organization is null then
    if (v_row->>'client_id')::uuid is distinct from v_actor then raise exception using errcode = '42501', message = 'Record unavailable.'; end if;
  else
    perform 1 from public.client_organizations o join public.client_organization_members m on m.organization_id = o.id
      where o.id = v_organization and o.status = 'active' and m.profile_id = v_actor for share of o, m;
    if not found then raise exception using errcode = '42501', message = 'Record unavailable.'; end if;
  end if;

  -- Client ownership alone must not expose internal drafts or work in revision.
  if v_row->>'issued_at' is null or
    (p_kind = 'proposal' and v_row->>'status' not in ('issued', 'accepted', 'changes_requested', 'declined', 'expired', 'withdrawn')) or
    (p_kind = 'agreement' and v_row->>'status' not in ('issued', 'questions', 'accepted', 'declined', 'expired', 'superseded')) then
    raise exception using errcode = '42501', message = 'Record unavailable.';
  end if;

  if p_kind = 'agreement' and v_row->>'document_file_id' is not null then
    select exists(select 1 from public.documents where id = (v_row->>'document_file_id')::uuid) into v_is_document;
    select exists(select 1 from public.media_files where id = (v_row->>'document_file_id')::uuid) into v_is_media;
    if v_is_document and not v_is_media then v_link := pg_catalog.jsonb_build_object('document_id', v_row->>'document_file_id');
    elsif v_is_media and not v_is_document then v_link := pg_catalog.jsonb_build_object('media_file_id', v_row->>'document_file_id'); end if;
  end if;
  v_row := v_row || pg_catalog.jsonb_build_object('_document_link', v_link);
  v_document := public._meridian_commercial_document(p_kind, v_row);
  v_version := pg_catalog.encode(pg_catalog.sha256(pg_catalog.convert_to(v_document::text, 'UTF8')), 'hex');
  v_now := pg_catalog.clock_timestamp();
  if p_kind = 'proposal' and v_row->>'status' = 'issued' and ((v_row->>'expires_at')::timestamptz is null or (v_row->>'expires_at')::timestamptz > v_now) then
    v_actions := '["accept_proposal", "request_proposal_changes", "decline_proposal"]'::jsonb;
  elsif p_kind = 'agreement' and v_row->>'status' in ('issued', 'questions') then
    v_actions := '["request_agreement_revision", "decline_agreement"]'::jsonb;
    if v_link is not null then v_actions := v_actions || '["accept_agreement"]'::jsonb; end if;
  end if;

  if p_action is null then
    select coalesce(pg_catalog.jsonb_agg(r.entry order by r.created_at desc), '[]'::jsonb) into v_history from (
      select pg_catalog.jsonb_build_object('id', c.id, 'action', c.action, 'status', c.result_status, 'note', c.note, 'created_at', c.created_at, 'version_token', c.version_token) as entry, c.created_at
      from public.client_commercial_responses c where (p_kind = 'proposal' and c.proposal_id = p_id) or (p_kind = 'agreement' and c.agreement_id = p_id)
      order by c.created_at desc, c.id desc limit 20
    ) r;
    return pg_catalog.jsonb_build_object('document', v_document, 'version', v_version, 'actions', v_actions, 'responses', v_history, 'document_link', v_link);
  end if;

  if p_version is null or p_version !~ '^[0-9a-f]{64}$' then raise exception using errcode = '22023', message = 'Review the current document before responding.'; end if;
  select * into v_existing from public.client_commercial_responses c
    where c.actor_id = v_actor and c.version_token = p_version and c.action = p_action
      and ((p_kind = 'proposal' and c.proposal_id = p_id) or (p_kind = 'agreement' and c.agreement_id = p_id));
  if found then
    if v_existing.note is distinct from v_note then raise exception using errcode = '40001', message = 'The response changed. Reload the document.'; end if;
    return pg_catalog.jsonb_build_object('response_id', v_existing.id, 'status', v_row->>'status', 'recorded_status', v_existing.result_status, 'consent_id', v_existing.consent_id, 'duplicate', true);
  end if;
  if v_version <> p_version or not (v_actions ? p_action) then raise exception using errcode = '40001', message = 'The document changed or is no longer open for response.'; end if;
  v_next := case p_action when 'accept_proposal' then 'accepted' when 'accept_agreement' then 'accepted'
    when 'decline_proposal' then 'declined' when 'decline_agreement' then 'declined'
    when 'request_proposal_changes' then 'changes_requested' when 'request_agreement_revision' then 'questions' end;
  if v_next is null then raise exception using errcode = '22023', message = 'Unsupported response.'; end if;
  if v_next = 'accepted' and p_accept is distinct from true then raise exception using errcode = '22023', message = 'Confirm that you reviewed this version.'; end if;
  if v_next in ('changes_requested', 'questions') and v_note is null then raise exception using errcode = '22023', message = 'Describe your question or requested changes.'; end if;

  if p_kind = 'proposal' then
    update public.proposals p set status = v_next, client_response_note = v_note, updated_at = v_now where p.id = p_id returning pg_catalog.to_jsonb(p) into v_after;
  else
    update public.agreements a set status = v_next,
      accepted_by = case when v_next = 'accepted' then v_actor else a.accepted_by end,
      accepted_at = case when v_next = 'accepted' then v_now else a.accepted_at end,
      declined_at = case when v_next = 'declined' then v_now else a.declined_at end,
      updated_at = v_now where a.id = p_id returning pg_catalog.to_jsonb(a) into v_after;
  end if;
  if v_after->>'status' is distinct from v_next then raise exception using errcode = '40001', message = 'The response could not be recorded consistently.'; end if;
  if v_next = 'accepted' then
    v_consent_id := pg_catalog.gen_random_uuid();
    insert into public.consent_records (id, profile_id, agreement_id, project_id, consent_type, granted, document_type, document_version, purpose, method, metadata, granted_at, created_at)
      values (v_consent_id, v_actor, case when p_kind = 'agreement' then p_id end, (v_row->>'project_id')::uuid,
        p_kind || '_acceptance', true, p_kind, coalesce(v_row->>'version_label', p_version), 'Record acceptance of the reviewed commercial document', 'portal',
        pg_catalog.jsonb_build_object('record_id', p_id, 'response_id', v_response_id, 'version_token', p_version, 'document', v_document), v_now, v_now);
  end if;
  insert into public.client_commercial_responses (id, proposal_id, agreement_id, actor_id, action, result_status, version_token, note, document_snapshot, consent_id, created_at)
    values (v_response_id, case when p_kind = 'proposal' then p_id end, case when p_kind = 'agreement' then p_id end, v_actor, p_action, v_next, p_version, v_note, v_document, v_consent_id, v_now);
  insert into public.audit_log (id, actor_id, actor_role, actor_department_id, action, action_type, target_table, target_id, before_state, after_state, reason, summary, metadata, created_at)
    values (pg_catalog.gen_random_uuid(), v_actor, v_profile.role, v_profile.department_id, 'client_commercial_response', p_action,
      case when p_kind = 'proposal' then 'proposals' else 'agreements' end, p_id, v_document, public._meridian_commercial_document(p_kind, v_after || pg_catalog.jsonb_build_object('_document_link', v_link)), v_note,
      'Client recorded a response to a commercial document.', pg_catalog.jsonb_build_object('response_id', v_response_id, 'version_token', p_version), v_now);
  return pg_catalog.jsonb_build_object('response_id', v_response_id, 'status', v_next, 'consent_id', v_consent_id, 'duplicate', false);
end;
$$;
revoke all on function public.meridian_client_commercial(text, uuid, text, text, text, boolean) from public, anon;
grant execute on function public.meridian_client_commercial(text, uuid, text, text, text, boolean) to authenticated;

commit;
