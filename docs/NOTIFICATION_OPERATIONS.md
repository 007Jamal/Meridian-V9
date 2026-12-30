# Notification dispatch operations

The application has a durable `notification_deliveries` queue and a secret-protected worker endpoint. A host-side scheduler is not configured in this repository yet. Choose and verify the deployment host and plan before adding a cron file; this avoids assuming a schedule the host cannot run or enabling real email dispatch before the sender is accepted.

## Endpoint contract

Send an HTTPS `POST` request to `/api/internal/notifications/dispatch` with:

```http
Content-Type: application/json
x-meridian-dispatch-secret: <NOTIFICATION_DISPATCH_SECRET>
```

```json
{"limit":25}
```

The `limit` is optional, defaults to 25, and accepts only whole numbers from 1 to 100. Keep the secret in the scheduler's secret store. Do not put it in a query string, committed file, request body, or logs. The endpoint is not an Admin browser action.

## Worker behavior

- Pending first attempts are eligible immediately. Definite Resend rejections retry below five attempts after 1 minute, 5 minutes, 30 minutes and 2 hours.
- Transport-uncertain outcomes are marked for review and are not retried automatically.
- A claim left `processing` for more than 10 minutes is conditionally marked `failed` with an outcome-unknown review code. It is not returned to `pending`, because Resend may already have accepted the email.
- The Admin notification queue displays a fixed instruction for that review code. It omits raw provider errors, recipient addresses, message content, provider message IDs and metadata. It cannot resend or resolve the record.
- A run's `processed` value counts stale claims moved to review and pending deliveries handled. `results` gives only delivery IDs and safe result codes.
- Email action destinations pass the same Portal path allowlist used for in-app notifications and are rebuilt on Meridian's canonical HTTPS origin. Stored external URLs, unsupported routes, and query strings are omitted; an email body cannot turn a database value into an arbitrary external link.

## Concurrency contract

`tests/database/notification-claim.test.mjs` exercises the same `status = pending` and expected `attempt_count` compare-and-set used by the worker, with two overlapping transactions against a test-owned PostgreSQL container. Exactly one transaction claims the delivery, incrementing the attempt once. The test also verifies that finalization only updates a row still in `processing`; a second finalizer cannot replace a completed result. This is local PostgreSQL concurrency evidence for the SQL pattern, not a live Supabase/RLS, load-capacity or provider-delivery test.

## Scheduler and rollout

No Vercel Cron, GitHub Actions schedule, or other production scheduler is declared. Once the host is selected, run this endpoint no slower than the desired notification latency permits; the retry delays are minimum waits, and the next scheduled invocation performs the retry. Test schedule, secret injection, authentication, provider response handling and stale-claim behavior in isolated staging before enabling production dispatch. Provider idempotency and a manual retry/reconciliation workflow are still required before uncertain deliveries can be safely resent.
