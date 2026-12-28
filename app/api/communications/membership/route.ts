import { NextResponse } from "next/server";
import { requireAdminAccess } from "@/lib/admin-core";

export const runtime = "nodejs";
async function auth() {
  return requireAdminAccess("communication.manage");
}
export async function POST(request: Request) {
  const { supabase, user, allowed } = await auth();
  if (!user) return NextResponse.json({ error: "Unauthorized." }, { status: 401 });
  if (!allowed) return NextResponse.json({ error: "Communication management permission required." }, { status: 403 });
  const body = await request.json().catch(() => null) as { channel_id?: string; profile_id?: string } | null;
  if (!body?.channel_id || !body.profile_id) return NextResponse.json({ error: "channel_id and profile_id are required." }, { status: 400 });
  const { data, error } = await supabase.from("channel_members").upsert({ channel_id: body.channel_id, profile_id: body.profile_id }, { onConflict: "channel_id,profile_id" }).select("*").single();
  if (error) return NextResponse.json({ error: "Unable to add channel member." }, { status: 400 });
  return NextResponse.json({ data }, { status: 201 });
}
export async function DELETE(request: Request) {
  const { supabase, user, allowed } = await auth();
  if (!user) return NextResponse.json({ error: "Unauthorized." }, { status: 401 });
  const channelId = new URL(request.url).searchParams.get("channel_id");
  const profileId = new URL(request.url).searchParams.get("profile_id");
  if (!channelId || !profileId) return NextResponse.json({ error: "channel_id and profile_id are required." }, { status: 400 });
  if (!allowed) return NextResponse.json({ error: "Communication management permission required." }, { status: 403 });
  const { error } = await supabase.from("channel_members").update({ left_at: new Date().toISOString() }).eq("channel_id", channelId).eq("profile_id", profileId).is("left_at", null);
  if (error) return NextResponse.json({ error: "Unable to remove channel member." }, { status: 400 });
  return NextResponse.json({ ok: true });
}
