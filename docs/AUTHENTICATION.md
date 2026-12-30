# Authentication implementation

The single `/login` entry now supports email magic links, email/password and Google OAuth through Supabase Auth. Existing login layout and branding are retained. `/forgot-password` requests a recovery email and `/reset-password` verifies a user session before presenting password fields. Supabase enforces the configured password policy.

A read-only request to the existing project's public Auth settings confirmed email is enabled, Google is disabled and signup is enabled. The login form discovers public provider settings and only displays Google when enabled. Discovery failure leaves email sign-in available. Enabling Google in Supabase makes it available on the next page load without a second application feature flag. This settings check does not verify email delivery or a successful authenticated session.

`/invite/[token]` accepts a Supabase invite token hash after an explicit button click. Opening the page does not consume the invitation. The application does not issue elevated authority from this token or change roles. After verification, the invited user continues to password setup. Creating/sending invitations with the correct organizational authority is a separate Admin onboarding workflow still to implement.

Password login returns through `/auth/complete`. OAuth, recovery and magic-link exchanges use `/auth/callback`, then the same completion handler. Completion checks the user and active profile. Suspended/inactive accounts are signed out locally. Authorized Admin users default to `/admin`; other active accounts default to `/portal`. Safe requested internal destinations are retained, with Admin destinations requiring Admin access.

V9 integration preserves its bare provider redirect URL: magic-link, Google and recovery requests use exactly `{origin}/auth/callback`. A short-lived same-site `meridian_auth_next` cookie carries the requested internal destination, with `Secure` on HTTPS. The callback binds session and verifier cookies directly to the redirect response, clears the destination cookie, and sends a fresh request through `/auth/complete` for account/role checks. Custom invitation callbacks go to the explicit acceptance screen; recovery token callbacks select password setup. Provider errors are returned generically without logging raw error descriptions or tokens.

Redirect validation rejects external URLs, protocol-relative URLs, backslashes, control characters and encoded slash/control variants. Account pages carry noindex metadata, auth/invite responses have no-referrer policies, and new private account routes are excluded from robots crawling.

Local callbacks preserve the actual loopback hostname because Next can normalize `127.0.0.1` to `localhost`, breaking cookie continuity. Proxy deployments can set the non-secret `APP_ORIGIN` to their canonical HTTPS origin if the framework sees an internal origin. Arbitrary forwarded-host headers do not determine redirect destinations. Verify the callback host on the actual staging deployment.

## Supabase configuration to verify in staging

- Enable the email authentication methods required by the architecture and configure the appropriate recovery/sign-in email templates.
- Enable Google in Supabase Auth and configure the Google application's OAuth credentials there. The browser application needs no Google client secret.
- Register the actual development, staging and production `/auth/callback` URLs in Supabase's allowed redirects. Configure the Google provider callback to the Supabase Auth callback URL supplied by the provider settings.
- Configure invitation emails to use the application's `/invite/{{ .TokenHash }}` URL if using the new explicit invitation screen. Standard Supabase PKCE links can continue using `/auth/callback` when configured appropriately.
- Verify profile creation for newly authenticated accounts and the supported account states. Current completion checks use the existing non-null `profiles.employment_status` field pending the independent account-status migration.
- Exercise sign-in, recovery, expired/used invitation links, logout and provider failures with dedicated staging accounts. Check provider/session rate limits and CAPTCHA configuration. UI code alone does not establish those controls.

No real recovery emails, OAuth account connections, invitations or password changes were performed for automated verification. Unit tests cover redirect validation and destination selection. Browser tests exercise form requests, OAuth URL construction, error states, explicit invitation acceptance and session requirements with mocked provider responses. `npm run test:browser` builds the current source and starts/stops a local production server on port 3100. It requires Playwright Chromium or a `CHROMIUM_PATH` executable. Provider configuration and full authenticated workflow tests remain outstanding.
