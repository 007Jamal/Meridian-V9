# Business workflow writes

The application now uses the recovered schema to validate ordinary record creation/editing separately from named transitions.

`lib/workflow-policy.ts` defines initial states, editable business fields, server actor columns and allowed transition context. Commercial, finance, HR, support, project and generic Admin resource handlers share this validation. They reject malformed object bodies, forged system/approval evidence, unexpected business fields, ownership changes through editors and attempts to set final states during creation. Activation uses `activation_status`; expenses record `submitted_by`.

`lib/record-writer.ts` applies edit-state predicates and a null `issued_at` condition inside updates of proposal, agreement and invoice records. Previously issued parent records remain protected even if they later move into a revision state. They require a new revision rather than rewriting issued terms. Unissued draft business records remain editable within the declared field lists. Invoice-item editing still needs parent-invoice state enforcement in the database transaction.

`lib/workflow-service.ts` authenticates using the shared permission guard, reads the actual state column, validates the transition and its extra fields, stamps trusted actor/time fields, then compares the previous state in the update. A competing transition that wins first causes a conflict response rather than a blind overwrite. This is a state comparison, not a full audit/outbox or cross-table transaction, and does not prevent every possible same-state or ABA race.

Invoice issuing still uses `issue_invoice`. Paid/partially-paid invoices and completed refunds require dedicated verified financial processing. Admin workflow updates cannot fabricate proposal/agreement acceptance or decline on a client's behalf. Generic permission-request approval is unavailable until its real grant/approval transaction has been recovered or implemented. The existing generic enquiries status path likewise requires a defined lifecycle action. Both return explicit workflow errors rather than pretending an unsupported workflow completed.

## Remaining boundaries

The [Admin proposal draft workspace](PROPOSALS.md) adds bounded recipient lookup, validated terms, exact amounts, immutable recipients/references and timestamp comparisons for unissued drafts. The generic resource/commercial editing paths no longer write proposal terms. The unapplied client commercial candidate provides versioned response transactions in an isolated PostgreSQL fixture; its live deployment and baseline reconciliation remain outstanding.

RLS, triggers, grants and function bodies still need recovery. Direct SDK writes require corresponding database rules. Client commercial actions still need current-version/state validation, organization-aware access and atomic versioned acceptance. Project completion still needs its explicit client review/approval transaction. Fields on resources outside the declared business rules, public content publishing, full financial immutability and department/assignment-specific permissions need further implementation. No live record changes were performed to test these handlers.

Regression tests verify state/actor protection, issued-document edit exclusions, real-schema column compatibility, dedicated financial/client actions, and malformed inputs. They do not establish deployed constraints or authenticated RLS behavior.
