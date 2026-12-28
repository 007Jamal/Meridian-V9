# Current structure-first build sequence

The user explicitly requested prioritizing the application structure and connecting SQL later. The uploaded architecture, the four approved roles and full completion requirements remain unchanged. This changes the order of work, not the saved goal. Record remaining integration tasks and continue useful application work without repeatedly requesting database SQL.

## What this increment delivers

| Workspace | Route | Structural behavior | Deferred integration |
| --- | --- | --- | --- |
| Commercial overview | `/admin/commercial` | Six connected lifecycle areas and the prerequisites before delivery | Aggregate pipeline metrics and scoped operational queues |
| Agreement list/review | `/admin/agreements`, `/[id]` | Bounded lists, version/issue/acceptance record, source links and revision context | Authorized document opening, immutable version/response evidence and issue/revision transactions |
| Agreement preparation | `/admin/agreements/new?proposal=<id>` | Source-linked title/version/document-name setup, validation, review and edit steps | Draft persistence, private file upload, legal templates, audit/outbox and issue actions |
| Activation workspace | `/admin/activations`, `/[id]`, `/review?agreement=<id>` | Decision records and separate proposal, agreement, finance and approval prerequisites | Verified finance evidence, approval transaction, project creation and notifications |
| Project workspace | `/admin/projects`, `/[id]?tab=...` | Bounded lists and overview/delivery/team/updates/documents sections; project managers can prepare milestone-linked tasks and review a separate client update/private context pair locally | Task/update persistence and delivery, assignment, templates, scheduling/availability, document operations, client review/completion and change orders |
| Navigation | Shared Admin shell | Lifecycle links and collapsed mobile navigation | Permission-aware navigation refinements and the remaining application modules |
| Client enquiries/organizations | `/portal/enquiries`, `/portal/organizations` and detail/preparation routes | Explicit account/membership scope, safe details, bounded request lists and review-only preparation | Submission, organization changes, membership operations and legal evidence |
| Client support/delivery review | `/portal/support`, `/portal/projects/[id]/review` | Client-facing case context, preparation without writes, stage/confirmation checks and connected navigation | Durable responses, routing, approvals and completion transactions |
| Client account settings | `/portal/profile/edit`, `/portal/profile/preferences` | Current values, explicit read failures/missing preferences and local preparation/review | Profile/preference writes, uniqueness/conflicts and delivery-policy acceptance |
| Client bookings/documents | `/portal/bookings`, `/portal/documents` and their detail/preparation routes | Bounded scoped records, booking time context, current document details, call preparation and file-opening recovery | Reservations/rescheduling, exact version sharing, generation, storage enforcement and provider acceptance |
| Client communication | `/portal/messages`, `/[id]` | Current-membership/context checks, bounded inbox/history, private/deleted content handling and recovery for the existing reply integration | Realtime, authoritative write rules, idempotency, attachments/mentions, read/delivery evidence and complete scope scaling |
| Client notifications | `/portal/notifications`, `/[id]` | Recipient-only all/unread pages, safe related-workspace links, stored read state and clear deferred actions | Read/dismissal writes, delivery guarantees, approval/announcement fan-out and provider acceptance |
| Client billing/referrals | `/portal/payments`, `/invoice/[id]`, `/portal/referrals`, `/[id]` | Invoice-authorized exact history, scoped read-only return checks and bounded own referral records without invented currency | Settlement/refunds/adjustments, non-invoice payments, organization return mappings, referral attribution/currency/payout evidence |
| Client meetings/overview | `/portal/meetings`, `/[id]`, `/portal`, `/portal/projects` | Scoped calls, approved visible minutes, independent failures, bounded project/update snapshots and connected next workspaces | Attendee-only mappings, invites/availability, full authoritative aggregates, delivery summaries and live workflow acceptance |
| Internal people/HR | `/admin/people`, `/admin/hr` and employee/engagement details | Bounded directory and separate HR views, role/relationship/department context and lifecycle checkpoints | Scoped HR/directory enforcement, invitations/protected changes, full lifecycle/availability and revocation transactions |
| Internal resources/communication | `/admin/resources`, `/admin/communications` and detail/preparation routes | Audience-aware current resources, local preparation/version acknowledgement, current-member inbox/history and channel context | Publication/acknowledgement transactions, versioned audiences, channel feeds, sends/membership/realtime and delivery guarantees |

Read adapters use the existing request-bound data client and server permission checks. Missing access/data connections render explicit unavailable or empty states. The application does not substitute test records in normal operation. Tests use an isolated offline provider; no real database operation is needed to verify screen behavior.

Agreement preparation remains in component memory until the user leaves the page. Its review screen explicitly says that no draft was saved, no document uploaded and nothing sent. Save/issue/revision and activation approval are disabled. No new write API is connected. Finance verification stays unknown rather than being inferred from an accepted agreement, account signup or a bare invoice status. A recorded prerequisite is not proof of the complete workflow.

## Continue in this order

1. Finish connected commercial/delivery screens and consistent loading, empty, validation, unavailable and permission states.
2. Maintain the [Client Portal structure](PORTAL_STRUCTURE.md), including billing/referrals, meetings and bounded overview states. Carry its remaining workflow, authorization, provider and transactional gaps into integration without treating the screens as completed business flows.
3. Extend the [internal operations structure](INTERNAL_STRUCTURE.md) into permission/governance, complete people lifecycle, support/notification operations, content/SEO and AI workspaces from the architecture. Current internal lists/details and preparation do not complete those workflows.
4. Reconcile and connect database/RPC/storage/provider contracts as a dedicated integration pass. Restore deferred live checks, transactional audit/outbox, permissions/RLS and realistic staging fixtures.
5. Complete business-flow, accessibility, performance, provider and deployment acceptance. Production release still requires user approval; visual branding remains deferred.

Backend wiring is deferred, not considered complete or removed from scope. Preserve existing working integrations and data. Never enable a risky generic mutation merely to make a structural button appear functional.

## Evidence and follow-up

The user reports installing the invoice read API script. Its live verification is deliberately deferred under this instruction; no new Supabase test account, invoice, SQL query or schema change is performed in this increment. Local browser checks cover the new navigation, preparation review without writes, activation guards, project sections, failures, Client/signed-out boundaries and mobile navigation. The full application is still in progress.

Earlier structural increments passed 72/25, 78/31, 83/38, 89/44 and 95/50 unit/browser tests respectively. Internal operations now passes 102 unit tests, TypeScript and the final production build. The full 57-case offline browser regression passed, followed by eight focused final-build checks after the project/department guard addition. Offline desktop/mobile captures were inspected and test-owned servers stopped. These checks do not certify live database or provider behavior. New preparation, acknowledgement, notification and internal send actions remain disconnected from writes; existing Portal reply, invoice payment and file integrations are retained. Contractor project communication awaits its dedicated engagement/assignment scope, and full HR/publication/governance transactions remain open. Next structural priorities are permission/governance review, full people lifecycle, support/notification operations, content/SEO and AI workspaces; the architecture backlog and saved goal are unchanged.
