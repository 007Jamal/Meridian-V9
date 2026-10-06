import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";

export const runtime = "nodejs";
async function auth() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  return { supabase, user };
}
async function canManage(supabase: Awaited<ReturnType<typeof createClient>>, userId: string) {
  const { data: profile } = await supabase.from("profiles").select("role,employment_status").eq("id", userId).maybeSingle();
  if (!profile || profile.employment_status !== "active") return false;
  if (["founder", "ceo"].includes(profile.role)) return true;
  const [{ data: role }, { data: grant }] = await Promise.all([
    supabase.from("role_permissions").select("permission_key").eq("role_key", profile.role).eq("permission_key", "communication.manage").maybeSingle(),
    supabase.from("permission_grants").select("id").eq("user_id", userId).eq("permission_key", "communication.manage").eq("scope_type", "global").is("revoked_at", null).or(`expires_at.is.null,expires_at.gt.${new Date().toISOString()}`).maybeSingle()
  ]);
  return Boolean(role || grant);
}
export async function POST(request: Request) {
  const { supabase, user } = await auth();
  if (!user) return NextResponse.json({ error: "Unauthorized." }, { status: 401 });
  if (!(await canManage(supabase, user.id))) return NextResponse.json({ error: "Communication management permission required." }, { status: 403 });
  const body = await request.json().catch(() => null) as { channel_id?: string; profile_id?: string } | null;
  if (!body?.channel_id || !body.profile_id) return NextResponse.json({ error: "channel_id and profile_id are required." }, { status: 400 });
  const { data, error } = await supabase.from("channel_members").upsert({ channel_id: body.channel_id, profile_id: body.profile_id }, { onConflict: "channel_id,profile_id" }).select("*").single();
  if (error) return NextResponse.json({ error: "Unable to add channel member." }, { status: 400 });
  return NextResponse.json({ data }, { status: 201 });
}
export async function DELETE(request: Request) {
  const { supabase, user } = await auth();
  if (!user) return NextResponse.json({ error: "Unauthorized." }, { status: 401 });
  const channelId = new URL(request.url).searchParams.get("channel_id");
  const profileId = new URL(request.url).searchParams.get("profile_id");
  if (!channelId || !profileId) return NextResponse.json({ error: "channel_id and profile_id are required." }, { status: 400 });
  if (!(await canManage(supabase, user.id))) return NextResponse.json({ error: "Communication management permission required." }, { status: 403 });
  const { error } = await supabase.from("channel_members").update({ left_at: new Date().toISOString() }).eq("channel_id", channelId).eq("profile_id", profileId).is("left_at", null);
  if (error) return NextResponse.json({ error: "Unable to remove channel member." }, { status: 400 });
  return NextResponse.json({ ok: true });
}
