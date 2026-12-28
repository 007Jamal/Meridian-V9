# Enquiry review and proposal handoff

This increment advances architecture sections 16–17 and W03. `/admin/inquiries` now supports a 25-record page plus one sentinel, stable created-time/ID ordering, bounded searches by contact name, email, business or service, preserved search context across pages and distinct load-error/empty states. It uses the request's Supabase client and server CRM permission checks throughout.

The public contact wizard requires a non-empty name and valid email before it advances past the details step, matching the server's required fields. On send failures it displays a bounded error message returned by the contact API instead of replacing it with a generic message. The offline browser regression checks missing name, malformed email, correction, forward navigation and no premature write; provider delivery and durable retry remain unverified.

`/admin/inquiries/[id]` displays the submitted request, contact, budget/timeline/preferences, client-facing message, internal review explanation, next action and recorded consent timestamps. Existing notes/states are read without inventing database transitions. It shows up to ten recent linked proposals and separates guest submissions from linked accounts. Submitter IP is not selected.

An authorized editor can open `/admin/proposals/new?inquiry=<uuid>`. The server loads only an accessible source enquiry and supplies bounded draft title/summary/scope defaults. The recipient remains an explicit choice even when an enquiry email matches an existing account. Creating a draft validates source access again, saves the existing `proposals.inquiry_id` foreign key and retains a back-link. Ordinary draft updates reject changes to that source, recipients, references or workflow evidence. The dedicated route still preserves exact decimal amounts, unissued/draft-only editing and version conflicts.

Tests cover pagination/search, guest review, explicit recipient choice, source persistence/back-links, unavailable/missing source handling, provider-error visibility, forged provenance and denial of Client calls to the Admin endpoint. Browser evidence uses the isolated offline provider; it does not establish live staff CRM grants or database-enforced provenance immutability. No schema migration, live business record, invoice, email or notification was created for this feature.

Validation passed on the completed increment: 62 unit tests, 38 isolated PostgreSQL checks, 19 browser checks, TypeScript and the production build. The database tests cover maintained SQL candidates/repairs and the new read-only inventory; they do not establish deployed project/invoice policies.

Review-state editing/approval, account/organization linking, duplicate-draft request idempotency, atomic audit/outbox writes, document issue/revision, agreement authoring and payment-gated activation remain in the blueprint. This is the enquiry-to-draft increment, not full lifecycle completion.
