import { NextResponse } from "next/server";
import { parseRecordWrite } from "@/lib/workflow-policy";
import { updateBusinessRecord } from "@/lib/record-writer";
import { jsonObject } from "@/lib/request-utils";
import { requireAdminAccess } from "@/lib/admin-core";
import { parseLimit, parseOffset, safeSearch } from "@/lib/admin-query";

export const runtime = "nodejs";

export async function GET(request: Request) {
  const { supabase, allowed } = await requireAdminAccess("projects.view");
  if (!allowed) return NextResponse.json({ error: "Forbidden." }, { status: 403 });
  const url = new URL(request.url);
  const limit = parseLimit(url.searchParams.get("limit"));
  const offset = parseOffset(url.searchParams.get("offset"));
  const q = url.searchParams.get("q")?.trim();
  let query = supabase.from("projects").select("*").order("updated_at", { ascending: false }).range(offset, offset + limit - 1);
  if (q) query = query.or(`title.ilike.%${safeSearch(q)}%,service_type.ilike.%${safeSearch(q)}%`);
  const { data, error } = await query;
  if (error) return NextResponse.json({ error: error.message }, { status: 400 });
  return NextResponse.json({ data });
}

export async function POST(request: Request) {
  const { supabase, user, allowed } = await requireAdminAccess("projects.create");
  if (!allowed || !user) return NextResponse.json({ error: "Forbidden." }, { status: 403 });
  const body = jsonObject(await request.json().catch(() => null));
  if (!body) return NextResponse.json({ error: "An object request is required." }, { status: 400 });
  if (!body?.client_id || !body?.title) return NextResponse.json({ error: "client_id and title are required." }, { status: 400 });
  const parsed = parseRecordWrite("projects", body, "create", user.id);
  if (!parsed.ok) return NextResponse.json({ error: parsed.error }, { status: 400 });
  const payload = parsed.payload;
  const { data, error } = await supabase.from("projects").insert(payload).select("*").single();
  if (error) return NextResponse.json({ error: error.message }, { status: 400 });
  return NextResponse.json({ data }, { status: 201 });
}

export async function PATCH(request: Request) {
  const { supabase, user, allowed } = await requireAdminAccess("projects.edit");
  if (!allowed || !user) return NextResponse.json({ error: "Forbidden." }, { status: 403 });
  const body = jsonObject(await request.json().catch(() => null));
  if (!body) return NextResponse.json({ error: "An object request is required." }, { status: 400 });
  if (typeof body.id !== "string" || !body.id) return NextResponse.json({ error: "Project id is required." }, { status: 400 });
  const { id, ...fields } = body;
  const parsed = parseRecordWrite("projects", fields, "update", user.id);
  if (!parsed.ok) return NextResponse.json({ error: parsed.error }, { status: 400 });
  const changes = parsed.payload;
  const result = await updateBusinessRecord(supabase, "projects", id, changes);
  return NextResponse.json(result.body, { status: result.status });
}
