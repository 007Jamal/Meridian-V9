# Meridian Solutions — Page & Navigation Specification

> Revised to match the *client-first* decisions in `docs/SCHEMA.md`: simplified roles
> (`super_admin`, `admin`, `staff`, `client`), a unified `clients` record for individuals and
> businesses, and a consolidated **Documents** section on the client detail page.

---

## 1. Route map

```
Public site        /  /services  /portfolio  /about  /blog  /contact  /privacy  /terms
Auth               /login                          /auth/callback
Client portal      /portal/*
Internal admin     /admin/*
```

`/admin` is **not** nested under `/portal`. Admin and client are separate applications with
separate shells and separate authorization.

---

## 2. Client portal (`/portal`)

| Route | Purpose |
| --- | --- |
| `/portal` | Dashboard: greeting, active projects, progress, outstanding invoices, proposals awaiting action, upcoming milestones, recent updates, recent documents. |
| `/portal/projects` | Project cards/table: project, status, progress, project manager, next milestone, due date. |
| `/portal/projects/[id]` | Client-safe detail only: overview, milestones, client-visible tasks, updates, files, team. **No financials beyond their own invoices.** |
| `/portal/documents` | Consolidated documents (see §4). |
| `/portal/invoices` | Invoice #, project, issued, due, amount, status, secure download. |
| `/portal/invoices/[id]` | Invoice, payments, receipts, secure view/download. |
| `/portal/proposals` | Proposal history + action required. |
| `/portal/messages` | Conversations with the Meridian team. |
| `/portal/meetings` | Scheduled calls and published minutes. |
| `/portal/bookings` | Self-service bookings. |
| `/portal/notifications` | Notification feed. |
| `/portal/profile` | Profile and permitted account settings. |

Portal access is bound to `clients` membership (`primary_user_id` + `client_users`), **not** to an
email address and **not** to an organization the client had to create.

---

## 3. Admin (`/admin`)

| Route | Purpose |
| --- | --- |
| `/admin` | Business dashboard: active clients, active projects, overdue work, new leads, pipeline value, outstanding/overdue invoices, proposals awaiting decision, recent activity. |
| `/admin/clients` | Client CRM (individuals **and** businesses in one list). |
| `/admin/leads` | Sales pipeline. |
| `/admin/projects` | All delivery work. |
| `/admin/tasks` | Cross-project task board. |
| `/admin/proposals` | Create/send/manage proposals. |
| `/admin/invoices` | Invoice management (existing). |
| `/admin/documents` | Internal + client document management. |
| `/admin/users` | Invite/deactivate users; manage membership and roles. |
| `/admin/content` | Website CMS (blog, portfolio, services, testimonials, SEO). |
| `/admin/settings` | Company/system configuration. |
| `/admin/audit` | Sensitive operational history. |

Existing `/admin/*` pages keep their current routes; the revised model changes the **data**
behind Clients and the **navigation** behind Documents, not the top-level admin routes.

---

## 4. Client detail page (revised)

```
/admin/clients/[id]
│
├── Header
│     ├── display_name          (individual name OR business name)
│     ├── client_type badge     Individual | Business
│     ├── status badge          Prospect | Active | Inactive | Archived
│     ├── account manager
│     └── primary contact (email / phone)
│
├── Overview        snapshot: projects, open invoices, proposals, recent activity
├── Projects        delivery work for this client
├── Documents       ── consolidated (see below)
├── Reports         marketing / performance reporting
└── Activity        chronological audit feed
```

### Documents tab — consolidated

Proposals and invoices live **inside** Documents. They keep their dedicated tables and lifecycles
(see `docs/SCHEMA.md` §6); the UI simply presents one consistent document experience.

```
Documents
├── Proposals                Draft · Sent · Accepted · Rejected
├── Invoices                 Issued · Outstanding · Paid
├── Contracts & Agreements   Signed · Unsigned
├── Project Files            Deliverables, assets, supporting files
└── Other Documents          Briefs, correspondence, attachments
```

Rules:

- Proposals and invoices remain first-class records with amounts, approval state, payment records
  and lifecycle transitions — they are **not** demoted to uploaded files.
- Files are served through RLS + short-lived signed URLs. Buckets are private.
- Acceptance/rejection is recorded in an audit trail, not merely a boolean flip.
- Payment status is written from the payment-provider webhook, never from the browser.

---

## 5. Individual vs business clients

The page renders identically for both; only the header label and a few fields differ.

| | Individual | Business |
| --- | --- | --- |
| Primary label | `display_name` (person) | `company_name` / `display_name` |
| Extra fields | — | contact person, industry, website, billing address |
| Multiple users | optional via `client_users` | optional via `client_users` |

No separate "client admin" concept exists for either.

---

## 6. Registration & onboarding

Both paths are supported:

```
Self-registration                      Admin-created / invited
──────────────────                     ───────────────────────
/login → signInWithOtp                 /admin/clients → create client
   │                                       │
   ▼                                       ▼
new auth user                          invite email (Resend)
   │                                       │
   ▼                                       ▼
profile created                        client accepts invite
   │                                       │
   ▼                                       ▼
linked to a clients row                linked to the same clients row
   │                                       │
   └───────────► RLS gates everything ◄────┘
```

Registration creates **identity only**. Access to business records still requires a `clients`
link; a brand-new self-registered user sees an empty portal until Meridian associates them with a
client (by email matching on the admin side, or by invitation).

---

## 7. Authentication contract (P0 — must hold before any UI work)

```
/login  →  signInWithOtp({ email, options:{ emailRedirectTo: {origin}/auth/callback?next=… } })
                         │
                         ▼
                 magic-link email
                         │
                         ▼
 {origin}/auth/callback?code=…&next=…   (or ?token_hash=…&type=magiclink)
                         │
                         ▼
   exchangeCodeForSession / verifyOtp  →  Set-Cookie on the redirect response
                         │
                         ▼
                     /portal  →  proxy refreshes session  →  portal layout reads user
```

Guarantees required:

- `next` is same-origin only (`lib/auth/safe-next.ts`).
- Auth cookies are written onto the redirect response itself (not only via `cookies()`).
- `proxy.ts` refreshes the session on every matched request and never crashes the site on a
  misconfigured key.
- Refresh, new tab, and sign-out all resolve to the correct auth state.
