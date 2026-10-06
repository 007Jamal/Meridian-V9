# Meridian Solutions — Finance & Document Update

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

### Hosting

- Deploy the Next.js application on Vercel (or another Node 22+ Next.js host).
- Point the public Meridian domain through Cloudflare DNS. Keep the application hostname proxied through Cloudflare when using Cloudflare WAF/DDoS protection and Turnstile.
- Do not add a second CDN in front of Vercel; let Next.js/Vercel handle application and asset caching.
- Configure the same environment variables from `.env.example` in the production host. Never expose service-role, Resend, Turnstile secret, DeepSeek, or notification-dispatch secrets as browser variables.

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

The lockfile already contains `@next/swc-linux-x64-gnu` for the current Next.js version. The sandbox used during development could not download that package from npm, so its local production build cannot be used as the final deployment verification. Vercel's Linux build environment should install it from the lockfile.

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

## Next.js 16.3.8 security upgrade

This release candidate targets Next.js 16.3.8. The dependency lockfile is intentionally left unchanged until a machine with npm registry access can regenerate it; do **not** run `npm ci` from this package until the lockfile has been regenerated.

On a networked Linux/CI machine:

```bash
node scripts/upgrade-next-16-3.mjs
npm run typecheck
npm run check:env
npm run build
```

Then run the deployment smoke test against the resulting Vercel deployment. Do not deploy the release candidate until the lockfile, Linux SWC package, production build, and smoke tests all pass.
