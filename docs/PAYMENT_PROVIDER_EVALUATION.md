# Payment provider evaluation: Paystack and Bachs

Reviewed against public provider pages on 2026-12-29. This is a product and integration assessment, not a merchant approval, legal opinion or live sandbox verification.

## Recommendation

Treat Bachs as a plausible optional provider alongside Paystack, rather than replacing Paystack or silently routing every customer to a new provider. Meridian's online software and professional services appear to fit Bachs' published supported-business categories. Bachs publishes Nigerian payment methods and NGN settlement support, a sandbox, hosted checkout, signed webhooks, refunds and payout APIs. Those features address the core shape of Meridian's invoice payment flow.

Keep Paystack as the existing first provider while the optional Bachs adapter is evaluated. Offer a provider choice only when that provider is enabled for Meridian's verified merchant account and supports the invoice currency/payment corridor. Do not treat Bachs' public feature or pricing pages as proof that a specific Meridian account can use every method or settlement currency.

## Public facts checked

- Bachs describes its product as payments and billing infrastructure with REST APIs and a sandbox; its docs distinguish sandbox (`sandbox-api.bachs.io`) from production (`api.bachs.io`) and sandbox keys from live keys.
- Its public materials list Nigerian bank transfer, virtual account and card pricing, and its homepage advertises African settlement including NGN, GHS, KES and ZAR. The pricing page currently lists no setup or monthly fees, but provider fees vary by method and corridor. Confirm account-specific rates and settlement details before showing fees or selecting a provider.
- Bachs' webhook docs identify `collection.succeeded` as the payment success event and say to verify the `X-Bachs-Signature` against the exact raw request body. Docs describe retrying failed deliveries up to five times and recommend durably storing the event, returning 2xx promptly, and doing slower processing asynchronously.
- Bachs checkout sessions use catalog product IDs. Its ad-hoc pricing guide permits a fixed one-off amount override, but the override must match the product's primary currency. A practical Meridian integration therefore needs a verified Bachs product mapping for each enabled invoice currency; a customer-supplied invoice value cannot replace that mapping.
- Refunds are asynchronous in Bachs' docs and report results through `refund.*` webhook events. A refund request is not proof that money has returned.
- Bachs lists software/SaaS, digital products, e-commerce and online services among its supported business categories, but account verification and method availability still apply.

## Integration rules

Use a provider adapter boundary, but keep provider-specific event verification and immutable references separate. A shared payment attempt must retain its provider, exact amount/currency, invoice and milestone scope, status, and unique provider reference. Bachs accepts decimal-string amounts while Paystack's existing policy uses exact minor units; convert only through a currency-exponent-aware server policy, never through a floating-point browser value.

The local `lib/payment-settlement-service.ts` now provides a shared contract for normalized, already-verified Paystack `charge.success` and Bachs `collection.succeeded` facts. It requires a trusted attempt from the same provider and exact reference/amount/currency matches before calling an atomic store. The existing Paystack policy wrapper preserves its current input shape. `lib/bachs-webhook-policy.ts` implements the documented signature check: preferred V2 and legacy V1 HMAC-SHA256, exact raw-body signing, multiple V2 rotation signatures, a 300-second timestamp tolerance, and a bounded UTF-8 body reader. It also normalizes account-scoped `collection.succeeded` events only when the status is exactly `SUCCEEDED`, a reference exists and the currency scale comes from caller-supplied trusted configuration. It declines accepted/overpaid states, missing references, wrong accounts and unsupported precision. The event ID is preserved as the provider delivery identity, including when Bachs reports `charge_id: null`. `lib/bachs-provider-client.ts` now provides a server-only raw-amount checkout initializer for explicit sandbox/live modes, requires matching key prefixes, a stable caller-supplied idempotency key and same-origin HTTPS callbacks, uses fixed Bachs API origins, and accepts only `checkout.bachs.io` response URLs. Network failures and 5xx responses are classified as uncertain; callers must reconcile the original attempt and key rather than create a replacement. The client is mock-tested and unmounted: no webhook route, durable event persistence/deduplication, trusted payment attempt adapter, or atomic settlement is connected, and no Bachs account credential or API operation has been verified.

For each provider, build checkout from an authorized invoice balance, verify an exact raw-body webhook signature, persist/deduplicate the provider event, compare amount/currency/reference to the prepared attempt, and settle invoice/milestone/receipt/outbox state atomically. Keep refunds and reconciliation as separately linked events. A browser redirect is not payment evidence. Replaying a provider event must not create a second settlement, receipt or referral commission.

## Remaining due diligence

- Confirm Bachs account verification and eligibility for Meridian Solutions, its exact local payment methods, settlement schedule, settlement accounts, fees, reserve/negative-balance rules, support path and dispute treatment.
- Confirm with a Bachs sandbox account that checkout, raw-body signature verification, repeated delivery, underpayment, failed payment, refund success/failure and payout states behave as documented.
- Compare those results against the Paystack sandbox and validate the shared invoice, receipt, refund, referral and reconciliation ledger in isolated staging.
- Keep production keys, webhooks, live charges and payouts off until account ownership, policies, schema/RLS, operator controls and sandbox acceptance are verified.

## Sources

- [Bachs public pricing](https://bachs.io/pricing)
- [Bachs supported business categories](https://docs.bachs.io/for-you/supported-businesses)
- [Bachs payment method support](https://docs.bachs.io/guides/payments/payment-method-support)
- [Bachs one-off checkout pricing](https://docs.bachs.io/guides/checkout/adhoc-pricing)
- [Bachs checkout session API](https://docs.bachs.io/api-reference/payments/create-checkout-session)
- [Bachs idempotency](https://docs.bachs.io/guides/idempotency)
- [Bachs webhook setup and verification](https://docs.bachs.io/guides/webhooks/overview)
- [Bachs refund guide](https://docs.bachs.io/guides/refunds)
- [Bachs documentation index](https://docs.bachs.io/llms.txt)
