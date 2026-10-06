# Meridian Solutions — Production Deployment Checklist

## 1. Application

- [ ] Use Node 22+ (the repository includes `.nvmrc`).
- [ ] Run `npm ci`.
- [ ] Run `npm run typecheck`.
- [ ] Run `npm run check:env`.
- [ ] Run `npm run build`.
- [ ] Deploy the source package without `node_modules` or `.next`.

## 2. Environment

Set every required variable from `.env.example` in the production environment. Server-only secrets include:

- `SUPABASE_SERVICE_ROLE_KEY`
- `TURNSTILE_SECRET_KEY`
- `RESEND_API_KEY`
- `DEEPSEEK_API_KEY`
- `NOTIFICATION_DISPATCH_SECRET`

Only `NEXT_PUBLIC_*` values are browser-visible.

## 3. Domain / Cloudflare / hosting

- [ ] Add `meridiansolutions.agency` to the application host.
- [ ] Configure the apex and `www` records according to the host's current domain instructions.
- [ ] Keep the web records proxied in Cloudflare if Cloudflare WAF/DDoS protection is desired.
- [ ] Use Full (strict) TLS at Cloudflare when the origin has a valid certificate.
- [ ] Enable managed WAF rules and keep Turnstile enabled for the public contact form.
- [ ] Do not place another generic CDN in front of Vercel/Next.js.

## 4. SEO / indexing

- [ ] Verify `/robots.txt` and `/sitemap.xml`.
- [ ] Verify canonical URLs and Open Graph metadata.
- [ ] Submit the production sitemap to Google Search Console and Bing Webmaster Tools.
- [ ] Check the production domain for 404s, redirect loops, mixed content, and canonical conflicts.
- [ ] Run Lighthouse/PageSpeed on the deployed site, especially home, services, portfolio, blog, and contact.

## 5. Functional smoke tests

- [ ] Public navigation and mobile navigation.
- [ ] Contact form + Turnstile + inquiry persistence.
- [ ] Contact email delivery.
- [ ] Login magic-link callback.
- [ ] Client portal authentication and protected routes.
- [ ] Admin publishing and public cache invalidation.
- [ ] Private document access.
- [ ] Paystack initialization/webhook flow.
- [ ] Canonical `meridian-ai` Edge Function flow.

## 6. Supabase

The production Supabase project should retain the existing RLS and Edge Function security model. Do not remove the intentional custom-auth handling from the public `meridian-ai` function or blindly convert existing `SECURITY DEFINER` functions to invoker mode; those functions are part of the current authorization model and require function-by-function review.
