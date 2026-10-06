import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { createServiceClient } from "@/lib/supabase/service";
import { boundedInt } from "@/lib/request-utils";

export const runtime = "nodejs";


function pickFields(value: unknown, fields: string[]) {
  if (!value || typeof value !== "object" || Array.isArray(value)) return null;
  const source = value as Record<string, unknown>;
  return Object.fromEntries(fields.filter((field) => Object.prototype.hasOwnProperty.call(source, field)).map((field) => [field, source[field]]));
}

async function auth() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  return { supabase, user };
}

export async function GET(request: Request) {
  const { supabase, user } = await auth();
  if (!user) return NextResponse.json({ error: "Unauthorized." }, { status: 401 });
  const url = new URL(request.url);
  const kind = url.searchParams.get("kind") || "conversations";
  const limit = boundedInt(url.searchParams.get("limit"), 50, 1, 100);
  if (kind === "channels") {
    const { data, error } = await supabase.from("channels").select("*").order("created_at", { ascending: false }).limit(limit);
    if (error) return NextResponse.json({ error: "Unable to load channels." }, { status: 400 });
    return NextResponse.json({ data: data ?? [] });
  }
  if (kind === "messages") {
    const conversationId = url.searchParams.get("conversationId");
    if (!conversationId) return NextResponse.json({ error: "Missing conversationId." }, { status: 400 });
    const { data: membership } = await supabase.from("conversation_members").select("conversation_id").eq("conversation_id", conversationId).eq("profile_id", user.id).is("left_at", null).maybeSingle();
    if (!membership) return NextResponse.json({ error: "Forbidden." }, { status: 403 });
    const { data, error } = await supabase.from("messages").select("*").eq("conversation_id", conversationId).order("created_at", { ascending: true }).limit(limit);
    if (error) return NextResponse.json({ error: "Unable to load messages." }, { status: 400 });
    return NextResponse.json({ data: data ?? [] });
  }
  const { data, error } = await supabase.from("conversations").select("*").order("updated_at", { ascending: false }).limit(limit);
  if (error) return NextResponse.json({ error: "Unable to load conversations." }, { status: 400 });
  return NextResponse.json({ data: data ?? [] });
}

export async function POST(request: Request) {
  const { supabase, user } = await auth();
  if (!user) return NextResponse.json({ error: "Unauthorized." }, { status: 401 });
  const body = await request.json().catch(() => null);
  if (!body || typeof body !== "object") return NextResponse.json({ error: "Invalid request." }, { status: 400 });
  const input = body as Record<string, unknown>;
  const kind = String(input.kind || "message");
  if (kind === "conversation") {
    const payload = pickFields(input.data, ["conversation_type", "project_id", "client_organization_id", "title", "status", "priority"]);
    if (!payload) return NextResponse.json({ error: "Invalid conversation payload." }, { status: 400 });
    const { data, error } = await supabase.from("conversations").insert({ ...payload, created_by: user.id }).select("*").single();
    if (error) return NextResponse.json({ error: "Unable to create conversation." }, { status: 400 });
    await supabase.from("conversation_members").upsert({ conversation_id: data.id, profile_id: user.id }, { onConflict: "conversation_id,profile_id" });
    return NextResponse.json({ data }, { status: 201 });
  }
  if (kind === "channel") {
    const payload = pickFields(input.data, ["name", "slug", "channel_type", "department_id", "project_id", "is_private"]);
    if (!payload) return NextResponse.json({ error: "Invalid channel payload." }, { status: 400 });
    const { data, error } = await supabase.from("channels").insert({ ...payload, created_by: user.id }).select("*").single();
    if (error) return NextResponse.json({ error: "Unable to create channel." }, { status: 400 });
    await supabase.from("channel_members").upsert({ channel_id: data.id, profile_id: user.id }, { onConflict: "channel_id,profile_id" });
    return NextResponse.json({ data }, { status: 201 });
  }

  if (kind === "poke") {
    const conversationId = String(input.conversationId || "");
    const recipientId = String(input.recipientId || "");
    if (!conversationId || !recipientId || recipientId === user.id) return NextResponse.json({ error: "conversationId and a different recipientId are required." }, { status: 400 });
    const { data: senderMembership } = await supabase.from("conversation_members").select("conversation_id").eq("conversation_id", conversationId).eq("profile_id", user.id).is("left_at", null).maybeSingle();
    const { data: recipientMembership } = await supabase.from("conversation_members").select("conversation_id").eq("conversation_id", conversationId).eq("profile_id", recipientId).is("left_at", null).maybeSingle();
    if (!senderMembership || !recipientMembership) return NextResponse.json({ error: "Forbidden." }, { status: 403 });
    const note = typeof input.note === "string" ? input.note.trim().slice(0, 280) : "";
    const service = createServiceClient();
    const { data, error } = await service.from("notifications").insert({
      recipient_id: recipientId, notification_type: "poke", title: "You were nudged",
      body: note || "You were nudged in a Meridian conversation.",
      priority: "important", related_entity_type: "conversation", related_entity_id: conversationId
    }).select("*").single();
    if (error) return NextResponse.json({ error: "Unable to send nudge." }, { status: 400 });
    return NextResponse.json({ data }, { status: 201 });
  }

  if (kind === "message") {
    const payload = pickFields(input.data, ["conversation_id", "body", "message_type", "parent_message_id"]);
    if (!payload || !payload.conversation_id || typeof payload.body !== "string" || !payload.body.trim()) return NextResponse.json({ error: "Invalid message." }, { status: 400 });
    if (payload.body.length > 4000) return NextResponse.json({ error: "Message is too long." }, { status: 400 });
    const { data: member } = await supabase.from("conversation_members").select("conversation_id").eq("conversation_id", payload.conversation_id).eq("profile_id", user.id).is("left_at", null).maybeSingle();
    if (!member) return NextResponse.json({ error: "Forbidden." }, { status: 403 });
    const { data, error } = await supabase.from("messages").insert({ ...payload, sender_id: user.id, message_type: payload.message_type || "message" }).select("*").single();
    if (error) return NextResponse.json({ error: "Unable to send message." }, { status: 400 });

    // Mentions are explicit notification targets; membership is re-checked so a
    // caller cannot use a mention payload to probe or notify an unrelated user.
    const rawMentions = Array.isArray(input.mentions) ? input.mentions : [];
    const mentionIds = [...new Set(rawMentions.filter((v): v is string => typeof v === "string" && v.length > 0))].slice(0, 25);
    if (mentionIds.length) {
      const { data: members } = await supabase
        .from("conversation_members")
        .select("profile_id")
        .eq("conversation_id", String(payload.conversation_id))
        .in("profile_id", mentionIds)
        .is("left_at", null);
      const allowedIds = (members ?? []).map((m) => m.profile_id).filter((id) => id !== user.id);
      if (allowedIds.length) {
        await supabase.from("message_mentions").insert(allowedIds.map((profileId) => ({
          message_id: data.id, mentioned_profile_id: profileId, mention_type: "user"
        })));
        const service = createServiceClient();
        await service.from("notifications").insert(allowedIds.map((profileId) => ({
          recipient_id: profileId, notification_type: "mention", title: "You were mentioned",
          body: "You were mentioned in a Meridian conversation.",
          priority: "important", related_entity_type: "message", related_entity_id: data.id
        })));
      }
    }

    if (input.mentionAll === true) {
      const { data: members } = await supabase
        .from("conversation_members")
        .select("profile_id")
        .eq("conversation_id", String(payload.conversation_id))
        .is("left_at", null);
      const targets = (members ?? []).map((m) => m.profile_id).filter((id) => id !== user.id);
      if (targets.length) {
        await supabase.from("message_mentions").insert(targets.map((profileId) => ({
          message_id: data.id, mentioned_profile_id: profileId, mention_type: "conversation"
        })));
        const service = createServiceClient();
        await service.from("notifications").insert(targets.map((profileId) => ({
          recipient_id: profileId, notification_type: "conversation_mention", title: "Conversation mention",
          body: "Everyone in this conversation was mentioned.",
          priority: "important", related_entity_type: "message", related_entity_id: data.id
        })));
      }
    }

    return NextResponse.json({ data }, { status: 201 });
  }
  return NextResponse.json({ error: "Unsupported communication operation." }, { status: 400 });
}

export async function PATCH(request: Request) {
  const { supabase, user } = await auth();
  if (!user) return NextResponse.json({ error: "Unauthorized." }, { status: 401 });
  const body = await request.json().catch(() => null) as Record<string, unknown> | null;
  if (!body?.messageId) return NextResponse.json({ error: "Missing messageId." }, { status: 400 });
  const payload = pickFields(body.data, ["body", "message_type", "parent_message_id"]);
  if (!payload) return NextResponse.json({ error: "Invalid message update." }, { status: 400 });
  const { data, error } = await supabase.from("messages").update({ ...payload, edited_at: new Date().toISOString() }).eq("id", String(body.messageId)).eq("sender_id", user.id).select("*").single();
  if (error) return NextResponse.json({ error: "Unable to edit message." }, { status: 400 });
  return NextResponse.json({ data });
}
export async function DELETE(request: Request) {
  const { supabase, user } = await auth();
  if (!user) return NextResponse.json({ error: "Unauthorized." }, { status: 401 });
  const messageId = new URL(request.url).searchParams.get("messageId");
  if (!messageId) return NextResponse.json({ error: "Missing messageId." }, { status: 400 });
  const { data, error } = await supabase.from("messages").update({ deleted_at: new Date().toISOString(), body: "[Message deleted]", edited_at: new Date().toISOString() }).eq("id", messageId).eq("sender_id", user.id).is("deleted_at", null).select("*").single();
  if (error) return NextResponse.json({ error: "Unable to delete message." }, { status: 400 });
  return NextResponse.json({ data });
}
