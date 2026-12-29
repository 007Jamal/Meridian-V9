import { after, NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { createServiceClient } from "@/lib/supabase/service";
import { contactInquiryInsert, hasDraftNoticeAcknowledgement } from "@/lib/contact-notice-policy";
import { readBoundedJson } from "@/lib/request-body";

const MAX_REQUEST_BYTES = 16 * 1024;

const MAX_LENGTHS = {
  name: 120,
  email: 254,
  business: 160,
  what: 120,
  budget: 120,
  timeline: 120,
  more: 5000,
  hear: 160,
};

function clean(value: unknown, max: number) {
  return typeof value === "string" ? value.trim().slice(0, max) : "";
}

function validEmail(value: string) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value);
}

async function verifyTurnstile(token: string, ip: string | null) {
  const secret = process.env.TURNSTILE_SECRET_KEY;
  if (!secret || !token) return false;
  const form = new FormData();
  form.append("secret", secret);
  form.append("response", token);
  if (ip) form.append("remoteip", ip);

  const response = await fetch("https://challenges.cloudflare.com/turnstile/v0/siteverify", {
    method: "POST",
    body: form,
    cache: "no-store",
  });
  if (!response.ok) return false;
  const result = (await response.json()) as { success?: boolean };
  return result.success === true;
}

export const runtime = "nodejs";

export async function POST(request: Request) {
  try {
    const parsed = await readBoundedJson(request, MAX_REQUEST_BYTES);
    if (!parsed.ok) return NextResponse.json({ error: parsed.status === 413 ? "This enquiry is too large. Please shorten it and try again." : "Invalid request." }, { status: parsed.status });
    const body = parsed.value && typeof parsed.value === "object" && !Array.isArray(parsed.value) ? parsed.value as Record<string, unknown> : {};
    const name = clean(body.name, MAX_LENGTHS.name);
    const email = clean(body.email, MAX_LENGTHS.email).toLowerCase();
    const business = clean(body.business, MAX_LENGTHS.business);
    const what = clean(body.what, MAX_LENGTHS.what);
    const budget = clean(body.budget, MAX_LENGTHS.budget);
    const timeline = clean(body.timeline, MAX_LENGTHS.timeline);
    const more = clean(body.more, MAX_LENGTHS.more);
    const hear = clean(body.hear, MAX_LENGTHS.hear);
    const token = clean(body.turnstileToken, 4096);
    const draftNoticeAcknowledged = hasDraftNoticeAcknowledgement(body);

    if (!name || !email || !validEmail(email)) {
      return NextResponse.json({ error: "A valid name and email are required." }, { status: 400 });
    }

    if (!draftNoticeAcknowledged) {
      return NextResponse.json({ error: "Please acknowledge the draft notice and authorize a response to your enquiry." }, { status: 400 });
    }

    const ip = request.headers.get("cf-connecting-ip") ?? request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ?? null;
    const verified = await verifyTurnstile(token, ip);
    if (!verified) {
      return NextResponse.json({ error: "Human verification failed. Please try again." }, { status: 403 });
    }

    const supabase = await createClient();
    const service = createServiceClient();
    const rateSubject = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(`inquiry:${ip || "unknown"}`));
    const rateHash = Array.from(new Uint8Array(rateSubject)).map((b) => b.toString(16).padStart(2, "0")).join("");
    const { data: rateResult, error: rateError } = await service.rpc("consume_rate_limit", {
      p_bucket: "contact:public", p_subject_hash: rateHash, p_limit: 5, p_window_seconds: 900, p_block_seconds: 900
    });
    if (rateError || !rateResult || rateResult.allowed !== true) {
      return NextResponse.json({ error: "Too many enquiries from this network. Please try again later." }, { status: 429 });
    }

    const { data: inquiry, error } = await supabase
      .from("inquiries")
      .insert(contactInquiryInsert({
        name,
        email,
        business,
        what,
        budget,
        timeline,
        more,
        hear,
      }))
      .select("id")
      .single();

    if (error) {
      return NextResponse.json({ error: "We could not save your enquiry right now." }, { status: 500 });
    }

    const resendKey = process.env.RESEND_API_KEY;
    const recipient = process.env.CONTACT_INBOX_EMAIL;
    const from = process.env.CONTACT_FROM_EMAIL;
    if (resendKey && recipient && from) {
      after(async () => {
        try {
          await fetch("https://api.resend.com/emails", {
            method: "POST",
            headers: { Authorization: `Bearer ${resendKey}`, "Content-Type": "application/json" },
            body: JSON.stringify({
              from,
              to: [recipient],
              reply_to: email,
              subject: `New Meridian enquiry from ${name}`,
              text: [
                `Name: ${name}`,
                `Email: ${email}`,
                `Business: ${business || "Not provided"}`,
                `Service: ${what || "Not provided"}`,
                `Budget: ${budget || "Not provided"}`,
                `Timeline: ${timeline || "Not provided"}`,
                `How they found us: ${hear || "Not provided"}`,
                "",
                more || "No additional message provided.",
                "",
                `Inquiry ID: ${inquiry.id}`,
              ].join("\n"),
            }),
            cache: "no-store",
            signal: AbortSignal.timeout(8000),
          });
        } catch {
          // The enquiry is already persisted; email delivery can be retried independently.
        }
      });
    }

    return NextResponse.json({ ok: true, inquiryId: inquiry.id });
  } catch {
    return NextResponse.json({ error: "Invalid request." }, { status: 400 });
  }
}
