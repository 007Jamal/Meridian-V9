import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";

export const runtime = "nodejs";
export async function POST(request: Request) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "Unauthorized." }, { status: 401 });
  const body = await request.json().catch(() => null) as { resource_id?: string; version?: number } | null;
  if (!body?.resource_id) return NextResponse.json({ error: "resource_id is required." }, { status: 400 });
  const { data: resource } = await supabase.from("resources").select("id,version_number,requires_acknowledgement,status").eq("id", body.resource_id).eq("status", "published").maybeSingle();
  if (!resource) return NextResponse.json({ error: "Resource not found." }, { status: 404 });
  const version = Number(body.version ?? resource.version_number);
  if (!Number.isInteger(version) || version < 1) return NextResponse.json({ error: "Invalid version." }, { status: 400 });
  const { data, error } = await supabase.from("resource_acknowledgements").upsert({ resource_id: resource.id, profile_id: user.id, version_number: version, acknowledged_at: new Date().toISOString() }, { onConflict: "resource_id,profile_id,version_number" }).select("*").single();
  if (error) return NextResponse.json({ error: "Unable to record acknowledgement." }, { status: 400 });
  return NextResponse.json({ data });
}
