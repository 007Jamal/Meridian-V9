import { NextResponse } from "next/server";
import { createServiceClient } from "@/lib/supabase/service";
import { requireAdminAccess } from "@/lib/admin-core";

export const runtime = "nodejs";
export async function GET() {
  const auth = await requireAdminAccess("ai.view");
  if (!auth.allowed) return NextResponse.json({ error: "Forbidden." }, { status: 403 });
  const service = createServiceClient();
  const { data, error } = await service.from("ai_alerts").select("*").order("created_at", { ascending: false }).limit(100);
  if (error) return NextResponse.json({ error: "Unable to load AI alerts." }, { status: 400 });
  return NextResponse.json({ data: data ?? [] });
}

export async function PATCH(request: Request) {
  const auth = await requireAdminAccess("ai.manage");
  if (!auth.allowed || !auth.user) return NextResponse.json({ error: "Forbidden." }, { status: 403 });
  const body = await request.json().catch(() => null) as { id?: string; acknowledged?: boolean } | null;
  if (!body?.id) return NextResponse.json({ error: "Alert id is required." }, { status: 400 });
  const service = createServiceClient();
  const patch = body.acknowledged === false ? { acknowledged: false, acknowledged_by: null, acknowledged_at: null } : { acknowledged: true, acknowledged_by: auth.user.id, acknowledged_at: new Date().toISOString() };
  const { data, error } = await service.from("ai_alerts").update(patch).eq("id", body.id).select("*").single();
  if (error) return NextResponse.json({ error: "Unable to update AI alert." }, { status: 400 });
  return NextResponse.json({ data });
}
