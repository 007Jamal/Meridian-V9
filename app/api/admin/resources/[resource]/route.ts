import { NextResponse } from "next/server";
import { parseRecordWrite } from "@/lib/workflow-policy";
import { updateBusinessRecord } from "@/lib/record-writer";
import { getResource, requireResource } from "@/lib/admin-api";
import { parseLimit, parseOffset } from "@/lib/admin-query";

export const runtime = "nodejs";

async function rejectUnverifiedGenericResource(resource: string, write: boolean) {
  const auth = await requireResource(resource, write);
  if (!auth.allowed) return NextResponse.json({ error: "Forbidden." }, { status: 403, headers: { "Cache-Control": "private, no-store" } });
  return NextResponse.json({ error: "Finance records require a verified dedicated workflow." }, { status: 410, headers: { "Cache-Control": "private, no-store" } });
}

export async function GET(request: Request, context: { params: Promise<{ resource: string }> }) {
  const { resource } = await context.params;
  const config = getResource(resource);
  if (!config) return NextResponse.json({ error: "Unknown resource." }, { status: 404 });
  if (config.genericEndpoint === false) return rejectUnverifiedGenericResource(resource, false);
  const auth = await requireResource(resource);
  if (!auth.allowed) return NextResponse.json({ error: "Forbidden." }, { status: 403 });
  const url = new URL(request.url);
  const limit = parseLimit(url.searchParams.get("limit"));
  const offset = parseOffset(url.searchParams.get("offset"));
  const { data, error } = await auth.supabase.from(config.table).select("*").range(offset, offset + limit - 1);
  if (error) return NextResponse.json({ error: "Unable to load resource." }, { status: 400 });
  return NextResponse.json({ data: data ?? [], limit, offset });
}

export async function POST(request: Request, context: { params: Promise<{ resource: string }> }) {
  const { resource } = await context.params;
  const config = getResource(resource);
  if (config?.genericEndpoint === false) return rejectUnverifiedGenericResource(resource, true);
  if (!config?.writable) return NextResponse.json({ error: "Resource is not writable." }, { status: 403 });
  const auth = await requireResource(resource, true);
  if (!auth.allowed) return NextResponse.json({ error: "Forbidden." }, { status: 403 });
  const parsed = parseRecordWrite(config.table, await request.json().catch(() => null), "create", auth.user!.id);
  if (!parsed.ok) return NextResponse.json({ error: parsed.error }, { status: 400 });
  const { data, error } = await auth.supabase.from(config.table).insert(parsed.payload).select("*").single();
  if (error) return NextResponse.json({ error: "Unable to create resource." }, { status: 400 });
  return NextResponse.json({ data }, { status: 201 });
}

export async function PATCH(request: Request, context: { params: Promise<{ resource: string }> }) {
  const { resource } = await context.params;
  const config = getResource(resource);
  if (config?.genericEndpoint === false) return rejectUnverifiedGenericResource(resource, true);
  if (!config?.writable) return NextResponse.json({ error: "Resource is not writable." }, { status: 403 });
  const auth = await requireResource(resource, true);
  if (!auth.allowed) return NextResponse.json({ error: "Forbidden." }, { status: 403 });
  const url = new URL(request.url);
  const id = url.searchParams.get("id");
  if (!id) return NextResponse.json({ error: "Missing id." }, { status: 400 });
  const parsed = parseRecordWrite(config.table, await request.json().catch(() => null), "update", auth.user!.id);
  if (!parsed.ok) return NextResponse.json({ error: parsed.error }, { status: 400 });
  const result = await updateBusinessRecord(auth.supabase, config.table, id, parsed.payload);
  return NextResponse.json(result.body, { status: result.status });
}

export async function DELETE(request: Request, context: { params: Promise<{ resource: string }> }) {
  const { resource } = await context.params;
  const config = getResource(resource);
  if (config?.genericEndpoint === false) return rejectUnverifiedGenericResource(resource, true);
  if (!config?.writable || !config.deletable) return NextResponse.json({ error: "Resource deletion is not permitted." }, { status: 403 });
  const auth = await requireResource(resource, true);
  if (!auth.allowed) return NextResponse.json({ error: "Forbidden." }, { status: 403 });
  const id = new URL(request.url).searchParams.get("id");
  if (!id) return NextResponse.json({ error: "Missing id." }, { status: 400 });
  const { error } = await auth.supabase.from(config.table).delete().eq("id", id);
  if (error) return NextResponse.json({ error: "Unable to delete resource." }, { status: 400 });
  return NextResponse.json({ ok: true });
}
