# Meridian Solutions — Data Model & Schema Specification

> **Status:** design authority for the revised *client-first* model.
> **Reconciled status:** the user selected the four-role model below. Imported SQL is retained as
> review candidates under `supabase/candidates/v9/`, not approved executable migrations. The live
> API baseline in `supabase/baseline/` establishes 88 entities and 18 RPC signatures; policy and
> function source remains incomplete. Earlier *Discovered* entries below were inferred from the
> data layer and must be reconciled against that evidence. See `supabase/MIGRATION_REVIEW.md`.

---

## 1. Design principles

1. **Identity ≠ authorization.** Supabase Auth (`auth.users`) answers *who you are*. Our own
   tables answer *what you may see*. Never use an email address as an authorization key.
2. **A client is not an organization.** An individual buying a website and a company buying a
   platform are both *clients*. `clients.client_type` distinguishes them; neither is forced to
   invent an organisation.
3. **RLS is the security boundary.** Hiding UI is not security. Every client-owned table enforces
   ownership at the database layer.
4. **Money is `numeric`, never float.** Payment status comes from provider webhooks, never from a
   browser request.
5. **Proposals and invoices are documents to the user, tables to the database.** They appear under
   a single *Documents* experience but keep their own tables, line items and lifecycle.

---

## 2. Roles (revised)

| Role | Scope |
| --- | --- |
| `super_admin` | Everything: permissions, users, billing, configuration, audit logs. |
| `admin` | Internal business management: clients, projects, proposals, invoices, content. |
| `staff` | Assigned operational work and authorized internal resources only. |
| `client` | Their own portal, restricted to records associated with them. |

There is **no** `client_admin` / `client_member` split. Multiple people can be attached to one
client through `client_users` (see §4) without inventing a client hierarchy.

### Application role compatibility

These are application mappings in `lib/access-policy.ts`, not verified live role rows. The
structure-first phase defers database inspection and changes. Preserve these aliases for
compatibility while using the approved four-role model in product behavior:

| Application role value | Canonical role |
| --- | --- |
| `founder` | `super_admin` |
| `ceo` | `admin` |
| `lead`, `contractor` | `staff` |
| `super_admin`, `admin`, `staff`, `client` | Same value |

Live role enum values, profile rows, grants and deployed policies still require reconciliation
before database integration. Do not treat these application aliases as a finding about production.

The unapplied candidate foundation migration defines helpers that recognise both vocabularies
(`public.is_staff()`, `public.is_super_admin()`). This does not establish their live presence,
ownership, grants or behavior.

---

## 3. Identity — `profiles`

| Field | Type | Notes |
| --- | --- | --- |
| `id` | `uuid` PK → `auth.users.id` | |
| `full_name` | `text` | |
| `email` | `text` | Mirrors auth email; not an authorization key. |
| `avatar_url` | `text` | |
| `phone` | `text` | |
| `job_title` | `text` | |
| `role` | `text` / enum | See §2 mapping. |
| `department_id` | `uuid` | *Discovered* internal-HR link. |
| `employment_status` | `text` | *Discovered* (`active` gates admin access). |
| `status` | `text` | `active` / `inactive` / `archived` (target). |
| `created_at` / `updated_at` | `timestamptz` | |

Never store passwords or provider credentials here.

---

## 4. Clients (revised core)

### `clients`

| Field | Type | Notes |
| --- | --- | --- |
| `id` | `uuid` PK | |
| `client_type` | `client_type` enum | `individual` \| `business` |
| `display_name` | `text` | Person's name, or business name. |
| `primary_user_id` | `uuid` → `auth.users.id` | Nullable for admin-created records. |
| `company_name` | `text` | Business clients only. |
| `contact_name` | `text` | |
| `email` | `text` | |
| `phone` | `text` | |
| `website` | `text` | |
| `industry` | `text` | |
| `billing_address` | `text` | |
| `status` | `client_status` enum | `prospect` \| `active` \| `inactive` \| `archived` |
| `account_manager_id` | `uuid` → `profiles.id` | |
| `notes` | `text` | Internal only. |
| `created_at` / `updated_at` | `timestamptz` | |

Constraints: `display_name` not null; `client_type = 'business'` should have `company_name`
(enforced softly in app, hard via CHECK once live data is clean).

### `client_users` (multiple authorised contacts)

| Field | Type |
| --- | --- |
| `id` | `uuid` PK |
| `client_id` | `uuid` → `clients.id` (cascade) |
| `user_id` | `uuid` → `auth.users.id` (cascade) |
| `is_primary` | `boolean` default false |
| `created_at` | `timestamptz` |

Unique `(client_id, user_id)`. A client user's access is the union of
`clients.primary_user_id = auth.uid()` and rows in `client_users`.

**Relationship**

```
auth.users / profiles          identity
        │
        ▼
     clients (individual | business)
        │  ├── client_users ──► additional auth users
        │
        ├──► projects ──► milestones ──► project_tasks
        │            └── documents / files
        ├──► proposals ──► proposal_items
        ├──► invoices  ──► invoice_items / payments / payment_receipts
        └──► reports / activity
```

---

## 5. Delivery

### `projects` *(Discovered columns in use)*

`id`, `title`, `service_type`, `service_id`, `status`, `client_facing_status`,
`client_status_message`, `next_action`, `client_id`, `client_organization_id`, `total_fee`,
`created_at`, `updated_at`. Target adds `description`, `priority`, `start_date`, `due_date`,
`budget`, `currency`, `progress`, `project_manager_id`.

### `milestones` *(Discovered)*

`id`, `project_id`, `title`, `client_facing_title`, `description`, `status`, `due_date`,
`order_index`, `client_visible`, `payment_amount`, `payment_percentage`, `payment_due_date`,
`payment_status`, `payment_required`.

### `project_tasks` *(Discovered)*

`id`, `milestone_id`, `title`, `client_facing_title`, `description`, `status`, `due_date`,
`order_index`, `visibility` (`internal` \| `client`).

> Client portal must filter `visibility = 'client'` **in the database (RLS)**, not only in the UI.

### `project_updates` (target, new)

`id`, `project_id`, `title`, `body`, `visibility`, `published_by`, `published_at`, `created_at` —
the client-facing project feed.

---

## 6. Commercial

### `proposals` / `proposal_items`

`proposals`: `id`, `client_id`, `lead_id`, `project_id`, `proposal_number` (unique), `title`,
`status` (`draft`/`sent`/`viewed`/`accepted`/`rejected`/`expired`), `currency`, `subtotal`,
`tax`, `discount`, `total`, `valid_until`, `terms`, `created_by`, `sent_at`, `accepted_at`,
`rejected_at`, timestamps.

`proposal_items`: `id`, `proposal_id`, `description`, `quantity`, `unit_price`, `amount`,
`sort_order`. Amounts derived/validated server-side.

### `invoices` / `invoice_items` / `payments` / `payment_receipts`

`invoices` *Discovered*: `id`, `invoice_number`, `client_id`, `client_organization_id`,
`description`, `status`, `amount`, `subtotal`, `discount_amount`, `tax_amount`, `total_amount`,
`currency`, `due_date`, `issued_at`, `paid_at`, `document_id`, `payment_mode`, `billing_name`,
`billing_email`, `billing_address`, `notes`, `project_id`.

`invoice_items` *Discovered*: `id`, `invoice_id`, `description`, `quantity`, `unit_price`,
`tax_amount`, `line_total`, `milestone_id`, `created_at`.

`payments` *Discovered*: `id`, `invoice_id`, `amount`, `currency`, `status`, `payment_method`,
`paid_at`, `provider_reference`, `milestone_id`, `created_at`.

`payment_receipts` *Discovered*: `id`, `invoice_id`, `payment_id`, `receipt_number`, `amount`,
`currency`, `status`, `issued_at`, `document_id`.

**Integrity rules:** `total >= 0`, `amount_paid <= total`, unique `invoice_number` /
`proposal_number`, payment `amount > 0`. Payment status is set from the Paystack webhook only.

---

## 7. Files & documents

Supabase Storage + a `media_files` registry and a `documents` view over it.

`documents` *Discovered*: `id`, `media_file_id`, `document_number`, `document_type`, `title`,
`description`, `project_id`, `client_id` (target), `visibility` (`client` \| `internal`),
`status`, `version_number`, `issued_at`, `created_at`.

`media_files` *Discovered*: `id`, `storage_bucket`, `storage_path`, `original_filename`,
`display_name`, `mime_type`, `file_size`, `file_category`, `owner_type`, `owner_id`,
`visibility`, `status`, `uploaded_by`, `metadata`.

**Storage paths:** `clients/{client_id}/projects/{project_id}/...`. Buckets stay **private**;
downloads are authorized via RLS and short-lived signed URLs.

The unified *Documents* UI composes four sources:

```
Documents
├── Proposals        ← proposals + proposal_items
├── Invoices         ← invoices + invoice_items + payments
├── Contracts        ← agreements
└── Files            ← media_files + documents (project files & other)
```

---

## 8. Supporting tables

- **`leads`** — CRM pipeline (`new`…`won`/`lost`), converts to a `client` when won.
- **`notifications`** *Discovered*: `id`, `recipient_id`, `notification_type`, `title`, `body`,
  `priority`, `action_url`, `related_entity_type`, `related_entity_id`, `read_at`,
  `dismissed_at`, `created_at`.
- **`audit_logs`** (target): `id`, `actor_user_id`, `client_id`, `action`, `entity_type`,
  `entity_id`, `before_data`, `after_data`, `ip_hash`, `user_agent`, `created_at`. Not exposed to
  clients.
- **Permissions** *Discovered*: `role_permissions(role_key, permission_key)`,
  `permission_grants(user_id, permission_key, scope_type, expires_at, revoked_at)`,
  `public.has_permission(text)`, `public.is_founder()`. Keep `has_permission` as the source of
  truth for internal RBAC; **do not** blanket-grant `execute` to `anon`.

---

## 9. RLS model

```
auth.uid()
   │
   ├─► profiles.role ∈ {super_admin, admin, staff}  → internal access
   │
   └─► client access:
          clients.primary_user_id = auth.uid()
          OR client_users.user_id  = auth.uid()
                    │
                    ▼
        projects.client_id / invoices.client_id / documents.client_id ...
```

Helper functions (defined in the foundation migration):

| Function | Purpose |
| --- | --- |
| `public.is_staff()` | true for `super_admin`/`admin`/`staff` **and** legacy `founder`/`ceo`. |
| `public.is_super_admin()` | true for `super_admin` **and** legacy `founder`. |
| `public.current_client_ids()` | set of client ids the caller may access. |
| `public.can_access_client(uuid)` | membership test used by child-table policies. |

Policies required on: `clients`, `client_users`, `projects`, `milestones`, `project_tasks`,
`project_updates`, `proposals`, `proposal_items`, `invoices`, `invoice_items`, `payments`,
`documents`, `media_files`, `conversations`, `messages`, `project_meetings`, `notifications`.

**Mandatory tests:** client A must fail to read/write client B's rows even with a known UUID;
a client must not read `visibility = 'internal'` tasks/documents; a client must not mutate
`invoices.status` or `proposals.total`.

---

## 10. Reconciliation with the live database

No executable reconciliation migration has been approved yet. Use this order of operations.

1. Run `supabase/introspection.sql` in the Supabase SQL editor and save the output.
2. Diff it against §3–§9. Produce a mapping table of *existing table → target table*.
3. Review `supabase/candidates/v9/0001_client_first_foundation.sql` against the actual baseline,
   resolve the findings in `supabase/MIGRATION_REVIEW.md`, test new/existing-table behavior and
   scope rules, then promote reviewed additive SQL to the executable migration directory.
4. Apply data backfills (role mapping, `clients` rows from `client_id`/`client_organization_id`).
5. Only then add FKs / tighten NOT NULLs / drop legacy columns.

### Migration phases

| Phase | Contents | Reversible |
| --- | --- | --- |
| 0001 foundation | `client_type`/`client_status` enums, `clients`, `client_users`, role helpers, RLS on new tables | yes |
| 0002 backfill | materialise `clients` from existing client references; map roles | yes (down script) |
| 0003 enforce | FKs, NOT NULL, CHECK constraints, RLS on existing tables | with care |
| 0004 cleanup | drop legacy columns once nothing reads them | no |

> The imported `0001` does not rename `profiles.role` or drop `client_organization_id`, but it
> **does** alter an existing `clients` table and replace a live helper. Its initial guarantee
> must not be treated as verification. Resolve the migration review before applying it.
