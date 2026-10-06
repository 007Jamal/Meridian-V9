import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";

export const runtime = "nodejs";

export async function POST(request: Request) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "Sign in is required for human escalation." }, { status: 401 });
  const body = await request.json().catch(() => null) as Record<string, unknown> | null;
  const conversationId = String(body?.conversationId || "");
  const reason = String(body?.reason || "User requested human assistance").slice(0, 1000);
  if (!conversationId) return NextResponse.json({ error: "Missing conversationId." }, { status: 400 });

  const { data: conversation } = await supabase.from("ai_conversations").select("id,profile_id,escalated_to_human").eq("id", conversationId).eq("profile_id", user.id).maybeSingle();
  if (!conversation) return NextResponse.json({ error: "Conversation not found." }, { status: 404 });
  if (conversation.escalated_to_human) return NextResponse.json({ ok: true, status: "already_escalated" });

  const { data: support, error: supportError } = await supabase.from("support_cases").insert({ client_id: user.id, title: "AI assistant escalation", description: reason, status: "open", priority: "normal", created_by: user.id }).select("id").single();
  if (supportError || !support) return NextResponse.json({ error: "Unable to create support case." }, { status: 400 });

  const { data: escalation, error } = await supabase.from("ai_escalations").insert({ ai_conversation_id: conversationId, support_case_id: support.id, reason, status: "open" }).select("*").single();
  if (error) return NextResponse.json({ error: "Unable to create escalation." }, { status: 400 });
  await supabase.from("ai_conversations").update({ escalated_to_human: true }).eq("id", conversationId).eq("profile_id", user.id);
  return NextResponse.json({ data: escalation, support_case_id: support.id }, { status: 201 });
}
