import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";

export const runtime = "nodejs";

export async function GET() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "Unauthorized." }, { status: 401 });
  const { data, error } = await supabase.from("notification_preferences").select("*").eq("profile_id", user.id).maybeSingle();
  if (error) return NextResponse.json({ error: "Unable to load preferences." }, { status: 400 });
  return NextResponse.json({ data });
}

export async function PATCH(request: Request) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "Unauthorized." }, { status: 401 });
  const body = await request.json().catch(() => null);
  if (!body || typeof body !== "object") return NextResponse.json({ error: "Invalid request." }, { status: 400 });
  const allowed = ["in_app_enabled", "email_enabled", "sms_enabled", "whatsapp_enabled", "urgent_email_enabled", "urgent_sms_enabled", "urgent_whatsapp_enabled"];
  const payload: Record<string, boolean> = {};
  for (const key of allowed) if (typeof (body as Record<string, unknown>)[key] === "boolean") payload[key] = (body as Record<string, boolean>)[key];
  const { data, error } = await supabase.from("notification_preferences").upsert({ profile_id: user.id, ...payload }, { onConflict: "profile_id" }).select("*").single();
  if (error) return NextResponse.json({ error: "Unable to save preferences." }, { status: 400 });
  return NextResponse.json({ data });
}
