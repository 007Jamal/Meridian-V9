import { NextResponse } from "next/server";
import { timingSafeEqual } from "node:crypto";
import { createServiceClient } from "@/lib/supabase/service";
import { notificationClaimed } from "@/lib/notification-dispatch-policy";

export const runtime = "nodejs";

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
  const body = await request.json().catch(() => ({})) as Record<string, unknown>;
  const limit = Math.min(Math.max(Number(body.limit || 25), 1), 100);
  const service = createServiceClient();
  const { data: deliveries, error } = await service
    .from("notification_deliveries")
    .select("id,notification_id,channel,status,attempt_count")
    .eq("status", "pending")
    .lt("attempt_count", 5)
    .order("created_at", { ascending: true })
    .limit(limit);
  if (error) return NextResponse.json({ error: "Unable to load notification queue." }, { status: 500 });

  const results = [];
  for (const delivery of deliveries ?? []) {
    const now = new Date().toISOString();
    const { data: claim, error: claimError } = await service.from("notification_deliveries").update({
      status: "processing", last_attempt_at: now, attempt_count: Number(delivery.attempt_count || 0) + 1
    }).eq("id", delivery.id).eq("status", "pending").select("id").maybeSingle();
    if (!notificationClaimed(claim, claimError, delivery.id)) { results.push({ id: delivery.id, status: claimError ? "claim_failed" : "claim_lost" }); continue; }

    const { data: notification } = await service.from("notifications").select("recipient_id,title,body,priority,action_url").eq("id", delivery.notification_id).maybeSingle();
    if (!notification) {
      await service.from("notification_deliveries").update({ status: "failed", error_message: "Notification not found." }).eq("id", delivery.id);
      results.push({ id: delivery.id, status: "failed" });
      continue;
    }

    if (delivery.channel !== "email") {
      await service.from("notification_deliveries").update({ status: "failed", error_message: `Channel ${delivery.channel} is not configured.` }).eq("id", delivery.id);
      results.push({ id: delivery.id, status: "unsupported" });
      continue;
    }

    const { data: profile } = await service.from("profiles").select("email,full_name").eq("id", notification.recipient_id).maybeSingle();
    const apiKey = process.env.RESEND_API_KEY;
    const from = process.env.RESEND_FROM_EMAIL?.trim() || process.env.CONTACT_FROM_EMAIL?.trim();
    if (!profile?.email || !apiKey || !from) {
      await service.from("notification_deliveries").update({ status: "failed", error_message: "Email delivery configuration is unavailable." }).eq("id", delivery.id);
      results.push({ id: delivery.id, status: "failed" });
      continue;
    }

    const response = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: { Authorization: `Bearer ${apiKey}`, "Content-Type": "application/json" },
      body: JSON.stringify({ from, to: [profile.email], subject: notification.title, text: `${notification.body}${notification.action_url ? `\\n\\n${notification.action_url}` : ""}` }),
    });
    const responseBody = await response.json().catch(() => ({}));
    if (!response.ok) {
      await service.from("notification_deliveries").update({ status: "pending", error_message: String(responseBody?.message || "Email provider error.") }).eq("id", delivery.id);
      results.push({ id: delivery.id, status: "retry" });
      continue;
    }
    await service.from("notification_deliveries").update({ status: "sent", sent_at: new Date().toISOString(), provider: "resend", provider_message_id: responseBody?.id || null, error_message: null }).eq("id", delivery.id);
    results.push({ id: delivery.id, status: "sent" });
  }
  return NextResponse.json({ processed: results.length, results });
}
