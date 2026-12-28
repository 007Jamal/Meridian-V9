# Permission implementation status

All server-side Admin permission decisions now use `requireAdminAccess` in `lib/admin-core.ts`, backed by the independently tested policy in `lib/access-policy.ts`. Finance access, invoice generation, publishing, task actions, workflow actions, channel membership, meeting pages and meeting invitations use this entry point.

## Current global permission contract

| Actor/evidence | Decision |
| --- | --- |
| Missing user/profile, non-active employment status or suspended profile | Deny |
| Active super_admin (legacy founder) | Allow global operation, subject to database policies and business invariants |
| Active admin (legacy ceo) opening `admin.view` | Allow Admin entry |
| Client identity | Deny internal Admin operations, even with a global grant. Client operations use their own tenant-scoped authorization paths. |
| admin/staff requesting another permission | Require a matching role permission or usable explicit global grant; role names alone do not grant domain authority |
| Unknown role | Deny even if a role/grant source returns evidence |
| Matching role permission | Allow the named global operation, subject to RLS and endpoint rules |
| Global grant | Match permission, start time reached, expiry strictly in future or absent, no revocation |
| Project/department/organization grant | Does not authorize a global operation |
| One-time or conditional grant | Not usable through this global guard until atomic consumption/condition evaluation is implemented |
| Multiple grants | Any independently valid matching grant suffices |
| Permission data unavailable | Unavailable evidence provides no authority; a separate successful evidence source can still authorize |

The user selected V9's canonical roles: `super_admin`, `admin`, `staff`, `client`. Legacy `founder` maps to `super_admin`, `ceo` to `admin`, and `lead`/`contractor` to `staff` without changing stored data. Permission lookup checks both the stored role key and canonical key. Role labels do not replace department, employment or contractor relationship data.

Domain permissions remain explicit until the reviewed permission catalog/default grants are available. This prevents compatibility aliases from silently creating broad finance, HR or membership powers. Suspended/inactive users are denied consistently, including finance and invitations. The API snapshot confirms `profiles.suspended_at`, `permission_grants.starts_at` and the other selected columns exist.

The existing `employment_status` field currently supplies account activity. The architecture calls for independent account/relationship/employment concepts. Reconcile those in the baseline migrations before supporting account states that cannot be expressed here.

## Boundaries still to implement

This change does not establish database RLS or replace database authorization. The API schema lists `has_permission` with only `p_permission`; it exposes no scope argument or implementation body. Recover those definitions before claiming consistent server/database semantics or extending helpers.

Remaining work includes department and assignment scope, contractor engagement expiry, client organization boundaries, explicit Founder governance invariants, approval chains, no self-elevation, conditional and one-time grants, audited issuance/revocation, and protecting direct SDK writes. Shared [business workflow validation](WORKFLOW_WRITES.md) now restricts ordinary creation/editing and transition fields for the declared business tables. Full database transactions and other resource-specific boundaries remain outstanding. An ordinary role grant must not circumvent those invariants.

Tests run locally with `npm test`. They exercise role defaults, inactive/suspended accounts, grant start and exact expiry boundaries, revocation, global versus project scope, multiple grants and evidence failures. They do not establish deployed RLS behavior. Add database/route integration tests as the schema and function source is recovered.

## Internal structure boundaries

The [internal operations increment](INTERNAL_STRUCTURE.md) retains these global guard semantics and additionally checks working relationships, resource audiences/departments/publication, current contractor engagement and private participation. Active non-client accounts can prepare a permission request locally without a `permissions.manage` grant; no persistence or approval occurs. Directory and HR permissions remain independent. Project-linked conversation/channel review requires current own project membership or authorized global project viewing; department-linked channels also require the same department unless highest governance applies. Actual current conversation/channel membership is always required by this participant UI, including for the highest role. Contractor internal communication stays unavailable until its dedicated project engagement/assignment contract is reconciled. These checks add no role defaults or SQL grants, cannot record a permission/resource/acknowledgement/lifecycle change, and do not certify deployed RLS or scoped exception semantics.
