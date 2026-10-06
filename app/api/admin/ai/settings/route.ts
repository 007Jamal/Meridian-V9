import { NextResponse } from "next/server";
import { createServiceClient } from "@/lib/supabase/service";
import { requireAdminAccess } from "@/lib/admin-core";

export const runtime = "nodejs";

export async function GET() {
  const auth = await requireAdminAccess("ai.view");
  if (!auth.allowed) return NextResponse.json({ error: "Forbidden." }, { status: 403 });
  const service = createServiceClient();
  const { data, error } = await service.from("ai_settings").select("id,provider,model,enabled,public_enabled,client_enabled,granted_balance,topped_up_balance,currency,warning_threshold,critical_threshold,last_balance,last_balance_check_at,manual_disabled_at,manual_disabled_by,updated_at").limit(1).maybeSingle();
  if (error) return NextResponse.json({ error: "Unable to load AI settings." }, { status: 400 });
  return NextResponse.json({ data });
}

export async function PATCH(request: Request) {
  const auth = await requireAdminAccess("ai.manage");
  if (!auth.allowed || !auth.user) return NextResponse.json({ error: "Forbidden." }, { status: 403 });
  const body = await request.json().catch(() => null) as Record<string, unknown> | null;
  if (!body) return NextResponse.json({ error: "Invalid payload." }, { status: 400 });
  const patch: Record<string, unknown> = {};
  for (const key of ["enabled","public_enabled","client_enabled","warning_threshold","critical_threshold","model"]) if (key in body) patch[key] = body[key];
  if (body.manual_disabled === true) { patch.manual_disabled_at = new Date().toISOString(); patch.manual_disabled_by = auth.user.id; patch.enabled = false; }
  if (body.manual_disabled === false) { patch.manual_disabled_at = null; patch.manual_disabled_by = null; }
  const service = createServiceClient();
  const { data, error } = await service.from("ai_settings").update(patch).not("id", "is", null).select("*").limit(1).maybeSingle();
  if (error) return NextResponse.json({ error: "Unable to update AI settings." }, { status: 400 });
  return NextResponse.json({ data });
}
