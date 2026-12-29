# Meridian Solutions — Application Workspace

The working base is Meridian-V9 with the independently developed authentication, authorization, proposal and verification work reconciled on `work/reconcile-v9`. The user-approved roles are `super_admin`, `admin`, `staff`, `client`, with compatibility for existing records. See [the reconciliation report](docs/V9_RECONCILIATION.md), [implementation blueprint](docs/IMPLEMENTATION_BLUEPRINT.md) and [fix log](fixlog.md) for completed work, evidence and remaining architecture requirements. Financial/provider descriptions below still require live integration verification.

This source includes the finance/document work for Meridian's client and admin portals.

## Invoice behavior
- Billing identity is pulled from the Meridian client profile automatically.
- Organization clients use the organization's legal/name record; individual clients use the client's profile name.
- Billing email is pulled from the client profile.
- Project service is used as the invoice service label. Where `projects.service_id` is populated, the canonical `services.name` is used; otherwise `projects.service_type` is used.
- Payment mode is intentionally simple: `full` or `milestone`.
- Invoice PDFs are private and stored in `generated-documents`.

## Receipt behavior
- A receipt is created automatically when a Paystack `charge.success` event is verified and the payment is successfully settled.
- A branded receipt PDF is generated and linked to the receipt record.
- Receipts remain available through the client portal and finance/admin invoice view.

## Portal access
- Client invoice detail shows invoice, payments, receipts, and secure document view/download.
- Finance/admin invoice list and detail pages are included under `/admin/invoices`.

## Production note
Run `npm install` and `npm run build` before production deployment. Configure the Supabase/Paystack/Resend/Turnstile environment variables in the deployment environment.


## Production deployment

### Required checks

```bash
npm ci
npm run typecheck
npm run check:env
npm run build
```

`npm run check:env` validates the required production environment variable names and the Supabase URL. It does not print or validate secret values.

`npm run check:supabase` separately checks whether the configured service credential is accepted by Supabase Auth and can perform zero-row reads on eight core tables. It prints status/error codes without keys or business rows. A valid API key can still encounter PostgreSQL table permission denial. See [the live access diagnosis](supabase/baseline/STATUS.md) before replacing credentials or changing grants.

### Hosting

- Deploy the Next.js application on Vercel (or another Node 22+ Next.js host).
- Point the public Meridian domain through Cloudflare DNS. Keep the application hostname proxied through Cloudflare when using Cloudflare WAF/DDoS protection and Turnstile.
- Do not add a second CDN in front of Vercel; let Next.js/Vercel handle application and asset caching.
- Configure the same environment variables from `.env.example` in the production host. Never expose service-role, Resend, Turnstile secret, DeepSeek, or notification-dispatch secrets as browser variables.
- The notification worker request, retry behavior, stale-delivery review state and scheduler rollout requirements are documented in [notification operations](docs/NOTIFICATION_OPERATIONS.md). No production scheduler is configured yet.

### Public caching

Public content uses five-minute Next.js/ISR caches with explicit revalidation tags for blog and portfolio publishing. The admin publish endpoint invalidates the affected public route/tag after a successful database update.

### Contact delivery

Contact submissions are persisted before the response is returned. Resend notification delivery is scheduled with Next.js `after()` so a slow email provider does not hold the visitor request open.

### Security

The application sends a restrictive CSP, HSTS, clickjacking protection, referrer policy, permissions policy, and `no-store`/`noindex` headers for API routes.

## Production deployment

### Linux/CI build and the Next.js SWC binary

Do not copy `node_modules` from a Windows machine into a Linux deployment. The Next.js package declares platform-specific optional SWC packages, and `npm ci` installs the correct native binary for the build machine when optional dependencies are enabled.

On Vercel/Linux, the normal build flow is:

```bash
npm ci --include=optional
npm run typecheck
npm run check:env
npm run build
```

The synchronized lockfile includes the platform-specific Next.js packages. A clean Node 22/npm 10.9.2 installation and local Linux production build have passed. Vercel's build and staging behavior still need separate verification.

### Vercel + Cloudflare

- Point the production hostname to Vercel.
- Keep the authoritative DNS zone in Cloudflare.
- Enable Cloudflare proxying only after Vercel's domain and TLS configuration is verified.
- Keep Supabase, Turnstile, and application secrets in Vercel environment variables; never commit `.env` files.
- Use the production environment checker before the first deployment.
- After deployment, run:

```bash
node scripts/verify-deployment.mjs https://meridiansolutions.agency
```

The smoke test checks the public pages, `robots.txt`, `sitemap.xml`, HTTP status, cache headers and indexing headers.

## Next.js security baseline

The manifest and lockfile currently pin Next.js 16.5.3. Use Node 22 and npm 10.9.2 with `npm ci --include=optional` for a reproducible install. The earlier upgrade helper pinned 16.3.8 and has been removed because running it would downgrade the current dependency.

For a future security upgrade, select a reviewed vendor-fixed release, update the exact manifest and lockfile together, then run `npm audit`, `npm test`, `npm run typecheck`, `npm run check:env` and `npm run build`. Verify the result in CI and staging before production approval.

## Implementation foundation

The implementation order and architecture audit are in [the blueprint](docs/IMPLEMENTATION_BLUEPRINT.md). Database baseline recovery is documented under [supabase/baseline](supabase/baseline/README.md). The current [permission contract](docs/PERMISSIONS.md) records implemented behavior and remaining database enforcement work.

Run `npm test` for permission, business workflow, redirect and metadata sanitization regression tests. The initial GitHub Actions workflow validates frozen installation, tests, route type generation and TypeScript. Production builds and database integration gates still need staging configuration and the recovered migration/function source.

Standard development and build commands now use the verified Webpack configuration. Run `npm run test:browser` to build the current source and exercise the authentication UI with mocked provider responses. Install a Playwright Chromium browser with `npx playwright install chromium`, or set `CHROMIUM_PATH` to an installed Chromium executable. The tests start and stop their own local production server on port 3100 and block external browser requests. No real auth emails or account mutations are performed.

The [proposal workspace](docs/PROPOSALS.md) adds private Admin drafts with validated terms and conflict detection. Its browser checks use a separate test-owned server on port 3101 with an in-memory provider. Run `npm run test:database` for the isolated PostgreSQL commercial/RLS and inventory checks; Docker is required. The fixture is not the deployed schema.

Live access findings are in [client verification](docs/CLIENT_ACCESS.md). `node scripts/verify-client-access.mjs --live-fixtures` explicitly opts into creating and cleaning up disposable Auth accounts. It is separate from CI/offline tests and currently reports the deployed recursive profile-update policy failure.
