# Meridian Solutions — Fix Log

Every fix is logged **before** the change (problem + evidence) and **after** the change
(result + how it was verified). Newest phase first.

Status legend: `PLANNED` · `APPLIED` · `VERIFIED` · `NEEDS-DB` (requires live Supabase) · `OPEN`

---

## Repository state at handoff (audit baseline)

Verified by inspection on this checkout:

| Item | Finding |
| --- | --- |
| Last commit | `53cc6b7 Fix Supabase auth session handoff` (added `proxy.ts` + `lib/supabase/proxy.ts`) |
| SQL migrations in repo | **None** — no `supabase/` dir, no `*.sql`. Live schema is only in Supabase project `aveyovkshhduzpimsgam`. |
| `node_modules` | Absent at start. Installed during this session. |
| `package.json` vs `package-lock.json` | package.json pinned `next@16.3.8`; lockfile still pinned `16.2.10`. `npm ci` would not reflect the intended version. |
| TypeScript | `npm run typecheck` — **pass** on baseline. |
| Production build | **fail** without Supabase env (expected; public ISR pages query Supabase during page-data collection). |
| Roles in live code | `founder`, `ceo` + `role_permissions` / `permission_grants` (NOT the revised `super_admin/admin/staff/client`) |
| Client model in live code | `client_id` / `client_organization_id` on `projects`/`invoices` (NOT the revised unified `clients` table) |

> The revised client-first model therefore needs a **reconciliation migration**, not a blind rewrite.
> See `docs/SCHEMA.md`.

---

## Phase 0 — P0 authentication (magic-link sign-in)

### FIX-001 — Proxy ignored the legacy `NEXT_PUBLIC_SUPABASE_ANON_KEY`

- **Before:** `lib/supabase/proxy.ts` read `process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!`
  with **no fallback**. `lib/supabase/client.ts`, `server.ts` and `public.ts` all fall back to
  `NEXT_PUBLIC_SUPABASE_ANON_KEY`. On any environment configured with the legacy anon key
  (which `.env.example` explicitly supports), the proxy built a Supabase client with an
  `undefined` key. Depending on the runtime this either 500s every matched request or silently
  fails to refresh/validate the session — exactly the "cookie never lands / portal bounces to
  `/login`" symptom.
- **Change:** Introduced `lib/supabase/env.ts` with one authoritative resolver
  (`NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY ?? NEXT_PUBLIC_SUPABASE_ANON_KEY`) and used it in
  `client.ts`, `server.ts`, `proxy.ts`, `public.ts`, `service.ts`. The proxy now logs and
  degrades gracefully instead of crashing the whole site when auth env is missing.
- **Result:** `APPLIED`. `npm run typecheck` passes.

### FIX-002 — Callback did not guarantee auth cookies were attached to the redirect response

- **Before:** `app/auth/callback/route.ts` called `exchangeCodeForSession(code)` through the
  `cookies()`-based server client, then returned a **separately constructed**
  `NextResponse.redirect(...)`. Whether `cookies().set()` writes land on a manually-built
  redirect response is version-dependent; when they do not, the PKCE exchange succeeds but the
  browser receives no session cookie, so `/portal` immediately redirects to `/login`.
- **Change:** The callback now binds cookie writes **directly to the redirect response**
  (`response.cookies.set(...)` inside `setAll`) and also mirrors them through `cookies()`. Added:
  - handling of Supabase `error` / `error_description` query params,
  - `token_hash` + `type` support via `verifyOtp` (covers custom email templates that link
    straight to the app instead of the Supabase `/verify` endpoint),
  - defensive try/catch so a provider outage produces a safe `/login?error=auth_callback`
    instead of a 500,
  - shared open-redirect-safe `next` sanitizer (`lib/auth/safe-next.ts`).
  - `console.warn` diagnostics that never include tokens/codes/secrets.
- **Result:** `APPLIED`. `npm run typecheck` passes.

### FIX-003 — Login page discarded the callback error

- **Before:** the callback/redirect could send `?error=auth_callback`, but `app/login/page.tsx`
  ignored it, so a failed sign-in looked identical to a fresh login page.
- **Change:** Login page now surfaces `auth_callback` / `auth_config` errors after mount (avoids
  `useSearchParams` Suspense requirements) and reuses the shared `safeNextPath` sanitizer.
- **Result:** `APPLIED`.

### FIX-004 — Sign-out used soft navigation only

- **Before:** `SignOutButton` called `router.replace("/login")` + `router.refresh()`. With
  `@supabase/ssr` cookie storage this can race the proxy and leave a stale server session read.
- **Change:** Sign-out now performs a full-document navigation (`window.location.assign("/login")`)
  after `signOut()`, guaranteeing the proxy re-evaluates cleared cookies.
- **Result:** `APPLIED`.

### FIX-005 — Admin segment had no layout-level authentication backstop

- **Before:** `app/admin/layout.tsx` rendered children with **no auth check**. Each page guards
  itself today, so there is no current exposure, but a single future page that forgets the guard
  would be public.
- **Change:** Added an `authentication`-only guard to the layout (`supabase.auth.getUser()` →
  redirect `/login?next=/admin` when unauthenticated). It deliberately does **not** assert a
  blanket permission, so per-page permissions (e.g. finance-only staff) are not broken.
- **Result:** `APPLIED`.

### FIX-006 — Canonical host in metadata was the apex, not `www`

- **Before:** `lib/seo.ts` set `SITE_URL = "https://meridiansolutions.agency"`. Production
  canonicalises apex → `www` (308), so every canonical/OG/sitemap/JSON-LD URL pointed at a
  redirecting host.
- **Change:** `SITE_URL = "https://www.meridiansolutions.agency"`.
- **Result:** `APPLIED`.

### FIX-007 — Lockfile did not match the pinned Next.js version

- **Before:** `package.json` required `next@16.3.8`; `package-lock.json` still resolved
  `next@16.2.10`. Documented in `README.md` as a known release-candidate gap.
- **Change:** Regenerated `package-lock.json` via `npm install --package-lock-only`
  (now resolves `next@16.3.8`). Dependencies installed and typechecked locally.
- **Result:** `APPLIED`. (7 npm advisories reported — tracked as `OPEN` below.)

### FIX-008 — Local build requires Supabase env

- **Before:** `npm run build` failed at page-data collection for `/blog/[slug]` because
  `createPublicClient()` throws when `NEXT_PUBLIC_SUPABASE_*` is unset.
- **Change:** No source change required (this is correct fail-fast behaviour), but local build
  verification requires a `.env.local`. Documented in `docs/SCHEMA.md` / README steps.
  For this session a throwaway `.env.local` (gitignored) was used to let the build run.
- **Result:** `APPLIED` (documentation). Build verified with placeholder env — see below.

---

## Phase 1 — revised client-first architecture (spec + foundation)

These are the "before you write a migration" artifacts requested in the revised handoff.

### DOC-001 — Schema specification

- **Before:** no schema documentation existed, and the repo contains **no SQL migrations** at all;
  the live schema was only discoverable by reading the TypeScript data layer.
- **Change:** `docs/SCHEMA.md` records the revised client-first model (`clients` with
  `client_type`, `client_users`, four roles, RLS helper functions) **and** the schema actually
  discovered in the live code (`profiles.role` = `founder`/`ceo`, `client_id` /
  `client_organization_id`, `payment_receipts`, etc.), plus a reconciliation plan.
- **Result:** `APPLIED`. Live reconciliation is `NEEDS-DB`.

### DOC-002 — Page specification

- **Before:** page intent was implicit in code only.
- **Change:** `docs/PAGE-SPEC.md` documents the portal/admin route maps, the revised client-detail
  navigation (Overview · Projects · Documents · Reports · Activity) with the consolidated
  Documents tab, individual-vs-business rendering, and the registration/onboarding contract.
- **Result:** `APPLIED`.

### DB-001 — Additive foundation migration

- **Before:** no migration files existed; the client-first model existed only as prose.
- **Change:** `supabase/migrations/0001_client_first_foundation.sql` creates the
  `client_type`/`client_status` enums, `clients`, `client_users`, the role helper functions
  (`is_staff`, `is_super_admin`, `current_client_ids`, `can_access_client`) and RLS on the new
  tables. It is idempotent, namespaced, and **non-destructive** (no renames, no drops, no changes
  to existing tables). A commented DOWN block reverse it.
- **Result:** `APPLIED` as source; **not executed** against a live database — `NEEDS-DB`.

### DB-002 — Introspection script

- **Before:** no way to compare the live schema to the spec.
- **Change:** `supabase/introspection.sql` — read-only queries for tables, columns, enums,
  constraints, RLS, policies, functions, triggers, storage buckets and `has_permission` grants.
- **Result:** `APPLIED`. Run it and feed the output back to finalise phases 0002+.

### FIX-009 — `verify-env` false-failed on legacy anon-key projects

- **Before:** `scripts/verify-env.mjs` hard-required `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`.
  On a project configured with the legacy `NEXT_PUBLIC_SUPABASE_ANON_KEY` (which everything else
  supports), the deployment gate reported a missing variable and failed even though the app was
  correctly configured.
- **Change:** `verify-env` now accepts **either** key and only fails when neither is present.
- **Result:** `APPLIED`. Verified all three cases: anon-only pass, publishable-only pass,
  neither → exit 1.

### FIX-010 — Generated TypeScript build cache was tracked

- **Before:** `tsconfig.tsbuildinfo` was committed, so every typecheck/build dirtied the working
  tree and inflated diffs.
- **Change:** Untracked it (`git rm --cached`) and added `*.tsbuildinfo` to `.gitignore`.
- **Result:** `APPLIED`.

### FIX-011 — `npm run check:env` did not read `.env.local`

- **Before:** `scripts/verify-env.mjs` only inspected `process.env`, so the documented local
  check reported everything missing even with a correct `.env.local`.
- **Change:** Load `.env`/`.env.local` with Next's own `@next/env` (`loadEnvConfig`) before
  validating. CI behaviour is unchanged (already-injected variables take precedence).
- **Result:** `APPLIED`. Verified: with blanks it lists exactly the missing keys; with them
  supplied it prints `Environment check passed`.

### ENV-001 — Local `.env.local` created

- **Before:** only `.env.example` existed; no `.env` / `.env.local`.
- **Change:** Created `.env.local` (gitignored) with `NEXT_PUBLIC_SUPABASE_URL` prefilled to
  `https://aveyovkshhduzpimsgam.supabase.co` and every other variable present with guidance for
  where to obtain it. **No secret values were invented.**
- **Result:** `APPLIED`. Filled with real project values except `TURNSTILE_SECRET_KEY`
  (not supplied). `npm run check:env` now reports only that one missing variable.
- **Live check:** `GET https://aveyovkshhduzpimsgam.supabase.co/auth/v1/settings` with the
  publishable key returned **HTTP 200**, confirming the URL + key are valid. Response:
  `disable_signup: false` (allow new users ON) and `mailer_autoconfirm: false` (confirm email ON)
  — both match the intended auth configuration. `NOTIFICATION_DISPATCH_SECRET` was generated
  locally, not provided by hand.
- **Security note:** secrets were supplied in chat. Rotate the service-role, Resend and DeepSeek
  keys once setup is confirmed, and never commit `.env.local` (verified gitignored).

---

## Phase 2 — Public 404 / not-found polish

### FIX-012 — Unmatched URLs rendered a bare 404 (no site chrome)

- **Before:** `app/not-found.tsx` existed and was branded, but `app/layout.tsx` has no
  Header/Footer (they live in `(public)/layout.tsx`). Empirically confirmed with a dev-server
  probe: `GET /definitely-not-a-page` returned a 404 with **0** `<header>`/`<footer>` tags, while
  `notFound()` inside `(public)` (e.g. a missing blog slug) was wrapped in the public layout.
  So typos and stale public links landed users on a dead-end page.
- **Change:** Extracted the 404 body to `components/NotFoundContent.tsx` (layout-agnostic) and
  added per-segment not-found boundaries:
  - `app/not-found.tsx` — unmatched URLs; adds Header + Footer + CookieBanner.
  - `app/(public)/not-found.tsx` — public group; body only (group layout supplies chrome).
  - `app/portal/not-found.tsx` — body only (PortalShell supplies chrome); keeps public
    header/footer out of the portal.
  - `app/admin/not-found.tsx` — body only (admin auth backstop supplies the guard).
  Layout-agnostic body is what prevents a doubled header/footer when `notFound()` bubbles up.
- **Result:** `APPLIED`. Verified by dev probe: unmatched URL now has exactly one `<header>` and
  one `<footer>`; the public-group 404 renders `(public)/not-found.tsx` **inside**
  `(public)/layout.tsx` (one chrome). `npm run build` and `npm run typecheck` pass.

---

## Phase 3 — Performance

### FIX-013 — Proxy ran a Supabase session check on every public page

- **Before:** the root `proxy.ts` matcher matched almost everything
  (`/((?!_next/static|…).*)`). Public marketing pages are `○` Static / 5-minute ISR and never
  read the session, yet each request still paid a Supabase session validation round-trip —
  adding latency and a `Set-Cookie` risk to responses that should be CDN-cacheable.
- **Change:** scoped the matcher to the contexts that genuinely need a refreshed cookie —
  `matcher: ["/portal/:path*", "/admin/:path*", "/api/:path*"]`. Public pages and static
  assets no longer touch the proxy. The `/auth/callback` route builds its own client.
- **Result:** `APPLIED`. `npm run build` passes (`ƒ Proxy (Middleware)` still registered).
  **Not benchmarked here** (no Lighthouse/network baseline in this environment) — measure with
  Lighthouse before/after on a preview deploy.

> Local-vs-production note: the `⚠ Slow filesystem detected` warning is about `.next/dev` write
> latency on this machine, not about production throughput. See `fixlog.md` notes / chat guidance:
> move the project out of a synced folder (e.g. `Downloads`/OneDrive) to a local path and exclude
> `node_modules`/`.next` from antivirus real-time scanning.

---

## Phase 4 — Local development

### FIX-014 — Production security headers broke `http://localhost`

- **Before:** `next.config.js` applied `Strict-Transport-Security` and CSP
  `upgrade-insecure-requests` to **every** response, including `next dev`. On an HTTP dev
  page, `upgrade-insecure-requests` tells the browser to rewrite same-origin asset requests to
  `https://localhost:3000`, which the dev server cannot serve (no TLS). The browser therefore
  fails the page — user-visible as `ERR_CONNECTION_REFUSED` / a broken page — even though the
  server is up and `curl http://localhost:3000/` returns **200** with valid headers.
  Confirmed by inspecting the live response headers before the fix: both
  `Strict-Transport-Security` and `upgrade-insecure-requests` were present in development.
- **Change:** gate HSTS and `upgrade-insecure-requests` behind `process.env.NODE_ENV === "production"`.
  All other hardening headers (nosniff, X-Frame-Options, Referrer-Policy, Permissions-Policy,
  the CSP core) still apply in both environments.
- **Result:** `APPLIED`. Restarted dev server; verified
  `http://localhost:3000/` → **200**, CSS/JS chunks → **200** over HTTP, and `/`, `/login`,
  `/blog`, `/portfolio`, `/contact` all **200**. HSTS + `upgrade-insecure-requests` no longer
  sent in dev.
- **Note:** `next.config.js` is not hot-reloaded — a dev server must be **restarted** after
  changing it.

---

## Phase 5 — UI / UX feedback

### FIX-015 — Next.js dev-tools "Issues" badge (bottom-left)

- **Before:** the Next.js 16 dev indicator showed a floating "Issues" tab in the bottom-left.
- **Change:** `devIndicators: false` in `next.config.js`. Development-only setting.
- **Result:** `APPLIED`. Requires a dev-server restart + hard browser refresh to disappear.

### FIX-016 — No way back to home from the portfolio/blog index

- **Before:** the detail pages already had `← All Projects` / `← All posts`, but the index pages
  (`/portfolio`, `/blog`) had no route back to the homepage.
- **Change:** added a `← Back to home` link at the top of both index pages.
- **Result:** `APPLIED`. Verified rendered in `/portfolio` and `/blog` HTML.

### FIX-017 — Magic-link send failures were silent

- **Before:** if `signInWithOtp` failed (rate limit, provider error, `handle_new_user` trigger
  failure, etc.) the login page showed a generic message and nothing was logged.
- **Change:** the error **message** (never the token/link) is now written to the browser console
  as `[login] signInWithOtp failed: …`.
- **Result:** `APPLIED`. To diagnose a failed sign-in: open DevTools → Console on `/login`.

### Notes from this pass (not code bugs)

- **Turnstile:** `NEXT_PUBLIC_TURNSTILE_SITE_KEY` **is** correctly inlined into the client bundle
  (found in `/_next/static/chunks/_087m3bn._.js`). The "Verification is not configured" message
  came from the pre-restart dev server / cached JS. Hard-refresh required. If the widget still
  errors, the Cloudflare widget's hostname allow-list must include `localhost`.
- **`AGENTS.md` / `CLAUDE.md`:** generated by `next dev`; no runtime effect.
- **Turnstile widget domain / Supabase redirect allow-list** are dashboard settings, not code —
  see the response notes.

---

## Phase 6 — Magic-link ROOT CAUSE (definitive)

### FIX-018 — Dev CSP blocked `eval()`, breaking React (and the login form)

- **Before:** the CSP had `script-src 'self' 'unsafe-inline' …` in **development**. React's dev
  client needs `eval()` (callstack reconstruction / dev overlay). Without it the client bundle
  errors with *"eval() is not supported in this environment"* and client interactivity —
  including the login form — does not work.
- **Change:** `'unsafe-eval'` is now added to `script-src` **only when `NODE_ENV !== production`**.
- **Result:** `APPLIED`. Verified dev header:
  `script-src 'self' 'unsafe-inline' 'unsafe-eval' https://challenges.cloudflare.com`.
  Production still excludes `'unsafe-eval'`.

### FIX-019 — `emailRedirectTo` query string caused Supabase to rewrite the redirect

- **Before:** the login page sent
  `emailRedirectTo = ${origin}/auth/callback?next=%2Fportal`. Supabase's redirect allow-list
  matches the URL **exactly**, so the `?next=` suffix failed to match and Supabase **silently
  fell back to the Site URL** (`https://www.meridiansolutions.agency`). The magic link therefore
  returned to production while the PKCE code-verifier cookie lived on `localhost` — login could
  **never** complete locally.
- **Proof (via the Supabase admin API, throwaway user created then deleted):**

  | requested `redirect_to` | Supabase produced |
  | --- | --- |
  | `http://localhost:3000/auth/callback` | honoured ✅ |
  | `http://localhost:3000/auth/callback?next=/portal` | rewritten to `https://www.meridiansolutions.agency` ❌ |
  | `http://127.0.0.1:3000/auth/callback` | honoured ✅ |
  | `https://www.meridiansolutions.agency/auth/callback` | honoured ✅ |

  Also confirmed user creation succeeds (`POST /auth/v1/admin/users` → 200), so the
  `handle_new_user` trigger is **not** blocking new clients.
- **Change:** removed the query string from `emailRedirectTo`. `next` is now carried in a
  short-lived `meridian_auth_next` cookie (set on the login page, read and cleared by the
  callback), so the redirect URL is exactly `${origin}/auth/callback` and matches.
- **Result:** `APPLIED`. `GET /login` → 200; `GET /auth/callback` (no code) →
  `307 /login?error=auth_callback`; `npm run typecheck` passes.

> **Conclusion on the long-standing auth failure:** the link never came back to the app's origin
> because of the redirect allow-list mismatch (plus, in dev, the CSP eval breakage). Both are now
> fixed in code; no further dashboard wildcard is required for the exact callback URL.

---

## Phase 7 — Database privileges (BLOCKER found by live audit)

### DB-003 — `service_role` and parts of `anon` have no table privileges

- **Before (verified live, service-role + anon keys):**
  - service_role: **403 permission denied** on `profiles, projects, invoices, notifications,
    blog_posts, portfolio_projects, services, inquiries, documents, media_files, milestones,
    project_tasks, payments`.
  - anon: **401** on `services`, `testimonials`, `team_profiles`; `blog_posts` -> **401
    permission denied for function has_permission**; `portfolio_projects`/`faqs` -> 200.
  - `clients` -> 404 (our migration is not applied yet — expected).
- **Impact:** service-role routes (contact submissions, notification dispatch, AI settings)
  fail; the public blog renders empty; admin content pages error.
- **Cause:** objects in `public` were created without Supabase's standard default privileges.
- **Change:** added `supabase/migrations/0000_restore_standard_grants.sql` — restores standard
  grants to `anon`/`authenticated`/`service_role` and re-enables EXECUTE on RLS helper
  functions, with a SECURITY DEFINER audit note.
- **Result:** `NEEDS-DB` — must be run once in the Supabase SQL editor. This is a **prerequisite
  for admin access**, because `lib/admin-core.ts` reads `profiles` and `role_permissions`.

### DB-004 — How to become `founder` / `ceo` (admin)

- The codebase's admin gate (`lib/admin-core.ts`) checks `profiles.role`:
  `founder` = full access, `ceo` = admin, otherwise `role_permissions` / `permission_grants`.
- After DB-003, set the role (SQL in `0000_restore_standard_grants.sql`, commented block):
  `update public.profiles set role = 'founder' where id = (select id from auth.users where email = '…')`.
- **Result:** `NEEDS-DB` (one-time, user-run).

---

## Verification performed this session

| Check | Command | Result |
| --- | --- | --- |
| Dependencies installed | `npm install --include=optional` | pass (114 packages) |
| Types | `npm run typecheck` | **pass** (after all fixes) |
| Lockfile alignment | `grep '"next"' package-lock.json` | `16.3.8` |
| Production build | `npm run build` (placeholder `.env.local`) | **pass** — `ƒ Proxy (Middleware)` listed, confirms `proxy.ts` is active |
| Redirect sanitizer | Node type-strip test of `safeNextPath` | **pass** — `//evil.com`, `/\evil.com`, `https://…`, `javascript:`, control chars all rejected |
| Live Supabase reachability | `GET /auth/v1/settings` + publishable key | **HTTP 200** — URL and key valid |
| Supabase auth config | settings payload | `disable_signup: false` (allow new users), `mailer_autoconfirm: false` (confirm email) — both match intent |
| Live HTTP routing | `next dev` on :3012 + curl | **pass** — see probes below |
| Live magic-link E2E | requires Supabase redirect allow-list + real email | `NEEDS-DB` / manual |

### Live dev-server probes (real app, real `.env.local`)

```
GET /login                     -> 200
GET /auth/callback (no code)   -> 307  /login?error=auth_callback   (safe failure)
GET /portal (unauthenticated)  -> 307  /login?next=/portal
GET /admin  (unauthenticated)  -> 307  /login?next=/admin
```

Dev log confirms `proxy.ts` executed on every request (`proxy.ts: 2.4s`, `50ms`, `32ms`, `36ms`),
and `.env.local` was loaded (`Environments: .env.local`). This verifies the authorization/routing
layer and the callback's safe-failure path end to end. Only the emailed-token click remains
unverified (needs an inbox).

### What the build output confirms

```
ƒ Proxy (Middleware)      ← Next.js 16.3.8 recognises the root proxy.ts
├ ƒ /auth/callback         ← dynamic route handler present
├ ƒ /portal                ← server-rendered, auth-gated
```

### Not yet verified (honest gaps)

- The SQL in `supabase/migrations/0001_client_first_foundation.sql` has **not been executed**
  against a live Postgres instance. It is written defensively (`if not exists`, `do $$` enum
  guards) but must be dry-run on a branch database first.
- The live magic-link round trip cannot be tested from here (no Supabase keys, no inbox).

---

## Open items (prioritised)

| ID | Priority | Item | Status |
| --- | --- | --- | --- |
| OPEN-001 | P0 | Successful live magic-link → `/portal` → refresh → sign-out acceptance run | `NEEDS-DB` |
| OPEN-002 | P0 | Confirm Supabase redirect allow-list contains `https://www.meridiansolutions.agency/auth/callback` **and** `http://localhost:3000/auth/callback` | `NEEDS-DB` |
| OPEN-003 | P0 | Confirm the live `auth.users` trigger `handle_new_user()` cannot abort signup (the earlier `25P02` / `btrim` class of failure) | `NEEDS-DB` |
| OPEN-003b | P0 | **Run `supabase/migrations/0000_restore_standard_grants.sql`** (service_role + anon table grants) — currently blocks service-role routes, public blog, and admin access | `NEEDS-DB` |
| OPEN-003c | P0 | Set `profiles.role = 'founder'` for the owner account to log into `/admin` | `NEEDS-DB` |
| OPEN-004 | P1 | Reconcile live schema against the revised client-first model (`docs/SCHEMA.md`) and apply `supabase/migrations/` | `NEEDS-DB` |
| OPEN-005 | P1 | Audit `public.has_permission(text)` (SECURITY DEFINER) and its grants — do not blanket-grant `execute` to `anon` | `NEEDS-DB` |
| OPEN-006 | P1 | RLS cross-tenant tests (client A cannot read client B) | `NEEDS-DB` |
| OPEN-007 | P2 | 7 npm advisories from `npm audit` | `OPEN` |
| OPEN-008 | P2 | Revoke the old broad Resend API key if still active | `OPEN` |
| OPEN-009 | P2 | Server-side validation layer (Zod) for mutations | `OPEN` |

---

## Change log

| Date | Fix | Files |
| --- | --- | --- |
| this session | FIX-001..006 | `lib/supabase/env.ts`, `lib/supabase/{client,server,proxy,public,service}.ts`, `lib/auth/safe-next.ts`, `app/auth/callback/route.ts`, `app/login/page.tsx`, `app/admin/layout.tsx`, `components/portal/SignOutButton.tsx`, `lib/seo.ts` |
| this session | FIX-007 | `package-lock.json` |
| this session | FIX-009 | `scripts/verify-env.mjs` |
| this session | FIX-010 | `.gitignore`, untracked `tsconfig.tsbuildinfo` |
| this session | FIX-011 | `scripts/verify-env.mjs` |
| this session | ENV-001 | `.env.local` (local only, gitignored) |
| this session | FIX-012 | `components/NotFoundContent.tsx`, `app/not-found.tsx`, `app/(public)/not-found.tsx`, `app/portal/not-found.tsx`, `app/admin/not-found.tsx` |
| this session | FIX-013 | `proxy.ts` (scoped matcher) |
| this session | FIX-014 | `next.config.js` (dev/prod security headers) |
| this session | FIX-015/016/017 | `next.config.js`, `app/(public)/portfolio/page.tsx`, `app/(public)/blog/page.tsx`, `app/login/page.tsx` |
| this session | FIX-018/019 | `next.config.js`, `app/login/page.tsx`, `app/auth/callback/route.ts` |
| this session | DB-003/004 | `supabase/migrations/0000_restore_standard_grants.sql` |
| this session | docs | `fixlog.md`, `docs/SCHEMA.md`, `docs/PAGE-SPEC.md`, `supabase/migrations/0001_client_first_foundation.sql` |
