# Admin proposal drafts

The commercial workspace now includes `/admin/proposals`, `/admin/proposals/new` and `/admin/proposals/[id]`. The list reads 25 records plus one pagination sentinel and distinguishes load failures from empty pages. `crm.view` or `crm.manage` permits viewing; `crm.manage` is required for recipient search, creation and editing. The server uses the signed-in user's Supabase client throughout, preserving database authorization rather than substituting a service credential.

Drafts support an individual client or an active organization, a title, summary, scope, line-based deliverables/exclusions, exact decimal amounts, six currencies and optional UTC expiry. Recipient searches are bounded to 20 results. The server validates active recipients, field types and lengths, bounded arrays, decimal precision, calendar timestamps and forged system fields. Ordinary edits cannot change recipients, references or workflow evidence. Structured legacy terms are protected from accidental flattening.

The [enquiry handoff](ENQUIRIES.md) now supplies bounded draft defaults and preserves the validated source in `inquiry_id`. Recipient selection stays explicit. Source access is checked again on creation, source provenance cannot be changed through ordinary draft edits, and the saved proposal links back to enquiry review.

References are allocated by the server with a UUID and never reassigned by the draft editor. A shared sequential numbering/document engine remains outstanding. Creating a draft does not issue it or notify the client. Only unissued `draft` rows are editable, and saves compare the loaded `updated_at` value inside the update. Stale or transitioned records return 409. Lost-response failures require checking the list before creating another draft; transactional request idempotency remains outstanding.

The generic resource and commercial editing endpoints no longer edit proposal terms. They direct writes through the dedicated validated draft path. Direct database writes still need corresponding recovered RLS and transaction rules.

## Remaining W03 work

Validation passed: 47 unit tests, 17 isolated PostgreSQL checks, TypeScript/production build and 12 browser checks. The authenticated proposal browser cases use an in-memory provider and test-only cookies; they cover create/reload/update, stale saves and issued-record protection without live Supabase writes.

Live staff write permission and the deployed policy baseline are unverified. The separate profile update fix now passes live checks; see [client access verification](CLIENT_ACCESS.md). No commercial database candidate was deployed. Atomic draft auditing, database-enforced enquiry linkage, proposal review/issue, immutable revision/reissue, client response deployment, notification outbox delivery, agreement authoring and payment-gated activation remain open. The proposal workspace and enquiry handoff do not complete the commercial lifecycle.
