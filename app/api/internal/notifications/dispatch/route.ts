import { NextResponse } from "next/server";
import { timingSafeEqual } from "node:crypto";
import { createServiceClient } from "@/lib/supabase/service";
import { emailPreferenceDecision, MAX_NOTIFICATION_DELIVERY_ATTEMPTS, notificationClaimed, notificationRetryDisposition, notificationRetryEligibilityFilter, notificationStaleProcessingCutoff } from "@/lib/notification-dispatch-policy";
import { MAX_NOTIFICATION_DISPATCH_REQUEST_BYTES, parseNotificationDispatchLimit } from "@/lib/notification-dispatch-request";
import { readBoundedResendJson, resendAcceptance, resendErrorMessage } from "@/lib/resend-response-policy";
import { readBoundedJson } from "@/lib/request-body";
import { NOTIFICATION_STALE_OUTCOME_REVIEW_CODE } from "@/lib/admin-operations-policy";
import { safeNotificationEmailAction } from "@/lib/portal-communication-policy";
import { SITE_URL } from "@/lib/seo";

export const runtime = "nodejs";

type DeliveryFinalization =
  | { status: "failed" | "pending"; error_message: string }
  | { status: "sent"; sent_at: string; provider: "resend"; provider_message_id: string; error_message: null };

async function finalizeDelivery(service: ReturnType<typeof createServiceClient>, id: string, update: DeliveryFinalization) {
  const { data, error } = await service.from("notification_deliveries").update(update)
    .eq("id", id).eq("status", "processing").select("id").maybeSingle();
  return notificationClaimed(data, error, id);
}

function authorized(request: Request) {
  const expected = process.env.NOTIFICATION_DISPATCH_SECRET;
  const supplied = request.headers.get("x-meridian-dispatch-secret");
  if (!expected || !supplied) return false;
  const a = Buffer.from(supplied);
  const b = Buffer.from(expected);
  return a.length === b.length && timingSafeEqual(a, b);
}

export async function POST(request: Request) {
  if (!authorized(request)) return NextResponse.json({ error: "Unauthorized." }, { status: 401 });
  const parsed = await readBoundedJson(request, MAX_NOTIFICATION_DISPATCH_REQUEST_BYTES);
  if (!parsed.ok) return NextResponse.json({ error: "Invalid dispatch request." }, { status: parsed.status });
  const limit = parseNotificationDispatchLimit(parsed.value);
  if (limit === null) return NextResponse.json({ error: "Dispatch limit must be a whole number from 1 to 100." }, { status: 400 });
  const service = createServiceClient();
  const dispatchStartedAt = new Date();
  const staleCutoff = notificationStaleProcessingCutoff(dispatchStartedAt);
  const { data: staleDeliveries, error: staleError } = await service.from("notification_deliveries")
    .select("id,last_attempt_at")
    .eq("status", "processing")
    .lt("last_attempt_at", staleCutoff)
    .order("last_attempt_at", { ascending: true })
    .limit(limit);
  if (staleError) return NextResponse.json({ error: "Unable to inspect stale notification deliveries." }, { status: 500 });
  const results = [];
  for (const delivery of staleDeliveries ?? []) {
    if (typeof delivery.last_attempt_at !== "string") {
      results.push({ id: delivery.id, status: "stale_claim_invalid" });
      continue;
    }
    const finalized = await service.from("notification_deliveries").update({
      status: "failed",
      error_message: NOTIFICATION_STALE_OUTCOME_REVIEW_CODE,
    }).eq("id", delivery.id).eq("status", "processing").eq("last_attempt_at", delivery.last_attempt_at)
      .lt("last_attempt_at", staleCutoff).select("id").maybeSingle();
    results.push({ id: delivery.id, status: notificationClaimed(finalized.data, finalized.error, delivery.id) ? "stale_outcome_needs_review" : finalized.error ? "stale_finalize_failed" : "stale_claim_changed" });
  }

  const { data: deliveries, error } = await service
    .from("notification_deliveries")
    .select("id,notification_id,channel,status,attempt_count")
    .eq("status", "pending")
    .lt("attempt_count", MAX_NOTIFICATION_DELIVERY_ATTEMPTS)
    .or(notificationRetryEligibilityFilter(dispatchStartedAt))
    .order("created_at", { ascending: true })
    .limit(limit);
  if (error) return NextResponse.json({ error: "Unable to load notification queue." }, { status: 500 });

  for (const delivery of deliveries ?? []) {
    const currentAttemptCount = delivery.attempt_count;
    if (typeof currentAttemptCount !== "number" || !Number.isSafeInteger(currentAttemptCount) || currentAttemptCount < 0 || currentAttemptCount >= MAX_NOTIFICATION_DELIVERY_ATTEMPTS) {
      results.push({ id: delivery.id, status: "attempt_count_invalid" });
      continue;
    }
    const attemptCount = currentAttemptCount + 1;
    const now = new Date().toISOString();
    const { data: claim, error: claimError } = await service.from("notification_deliveries")
      .update({ status: "processing", last_attempt_at: now, attempt_count: attemptCount })
      .eq("id", delivery.id)
      .eq("status", "pending")
      .eq("attempt_count", currentAttemptCount)
      .select("id")
      .maybeSingle();
    if (!notificationClaimed(claim, claimError, delivery.id)) { results.push({ id: delivery.id, status: claimError ? "claim_failed" : "claim_lost" }); continue; }

    const { data: notification } = await service.from("notifications").select("recipient_id,title,body,priority,action_url").eq("id", delivery.notification_id).maybeSingle();
    if (!notification) {
      const finalized = await finalizeDelivery(service, delivery.id, { status: "failed", error_message: "Notification is unavailable." });
      results.push({ id: delivery.id, status: finalized ? "failed" : "finalize_failed" });
      continue;
    }

    if (delivery.channel !== "email") {
      const finalized = await finalizeDelivery(service, delivery.id, { status: "failed", error_message: `Channel ${delivery.channel} is not configured.` });
      results.push({ id: delivery.id, status: finalized ? "unsupported" : "finalize_failed" });
      continue;
    }

    const { data: preferences, error: preferenceError } = await service.from("notification_preferences")
      .select("profile_id,email_enabled,urgent_email_enabled").eq("profile_id", notification.recipient_id).maybeSingle();
    const preference = preferenceError ? "unavailable" : emailPreferenceDecision(preferences, notification.recipient_id, notification.priority);
    if (preference !== "enabled") {
      const reason = preference === "disabled"
        ? "Email delivery is disabled by recipient preferences."
        : "Recipient email preference could not be verified. Review before sending.";
      const finalized = await finalizeDelivery(service, delivery.id, { status: "failed", error_message: reason });
      results.push({ id: delivery.id, status: finalized ? `preference_${preference}` : "finalize_failed" });
      continue;
    }

    const { data: profile } = await service.from("profiles").select("email,full_name").eq("id", notification.recipient_id).maybeSingle();
    const apiKey = process.env.RESEND_API_KEY;
    const from = process.env.RESEND_FROM_EMAIL?.trim() || process.env.CONTACT_FROM_EMAIL?.trim();
    if (!profile?.email || !apiKey || !from) {
      const finalized = await finalizeDelivery(service, delivery.id, { status: "failed", error_message: "Email delivery configuration is unavailable." });
      results.push({ id: delivery.id, status: finalized ? "failed" : "finalize_failed" });
      continue;
    }

    let response: Response;
    try {
      const actionUrl = safeNotificationEmailAction(notification.action_url, SITE_URL);
      response = await fetch("https://api.resend.com/emails", {
        method: "POST",
        headers: { Authorization: `Bearer ${apiKey}`, "Content-Type": "application/json" },
        body: JSON.stringify({ from, to: [profile.email], subject: notification.title, text: `${notification.body}${actionUrl ? `\n\n${actionUrl}` : ""}` }),
        signal: AbortSignal.timeout(8_000),
        cache: "no-store",
      });
    } catch {
      const finalized = await finalizeDelivery(service, delivery.id, {
        status: "failed",
        error_message: "Email outcome could not be confirmed. Review before retrying to avoid a duplicate.",
      });
      results.push({ id: delivery.id, status: finalized ? "outcome_unconfirmed" : "finalize_failed" });
      continue;
    }
    const responseBody = await readBoundedResendJson(response);
    if (!response.ok) {
      const disposition = notificationRetryDisposition(attemptCount);
      const providerError = resendErrorMessage(responseBody);
      const errorMessage = disposition === "exhausted"
        ? `Maximum delivery attempts reached. ${providerError.slice(0, 450)}`
        : disposition === "invalid" ? "Delivery attempt count is invalid. Review before retrying." : providerError;
      const finalized = await finalizeDelivery(service, delivery.id, {
        status: disposition === "retry" ? "pending" : "failed",
        error_message: errorMessage,
      });
      const resultStatus = disposition === "retry" ? "retry" : disposition === "exhausted" ? "attempts_exhausted" : "attempt_count_invalid";
      results.push({ id: delivery.id, status: finalized ? resultStatus : "finalize_failed" });
      continue;
    }
    const acceptance = resendAcceptance(responseBody);
    if (acceptance.kind === "unconfirmed") {
      const finalized = await finalizeDelivery(service, delivery.id, { status: "failed", error_message: "Provider acceptance could not be confirmed. Review before retrying to avoid a duplicate." });
      results.push({ id: delivery.id, status: finalized ? "outcome_unconfirmed" : "finalize_failed" });
      continue;
    }
    const finalized = await finalizeDelivery(service, delivery.id, { status: "sent", sent_at: new Date().toISOString(), provider: "resend", provider_message_id: acceptance.messageId, error_message: null });
    results.push({ id: delivery.id, status: finalized ? "sent" : "finalize_failed" });
  }
  return NextResponse.json({ processed: results.length, results });
}
