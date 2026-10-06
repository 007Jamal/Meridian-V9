import { NextResponse } from "next/server";
import { getResource, requireResource } from "@/lib/admin-api";
import { parseLimit, parseOffset } from "@/lib/admin-query";

export const runtime = "nodejs";

function cleanPayload(value: unknown) {
  if (!value || typeof value !== "object" || Array.isArray(value)) return null;
  const result = { ...(value as Record<string, unknown>) };
  delete result.id; delete result.created_at; delete result.updated_at;
  return result;
}

export async function GET(request: Request, context: { params: Promise<{ resource: string }> }) {
  const { resource } = await context.params;
  const config = getResource(resource);
  if (!config) return NextResponse.json({ error: "Unknown resource." }, { status: 404 });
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
  if (!config?.writable) return NextResponse.json({ error: "Resource is not writable." }, { status: 403 });
  const auth = await requireResource(resource, true);
  if (!auth.allowed) return NextResponse.json({ error: "Forbidden." }, { status: 403 });
  const payload = cleanPayload(await request.json());
  if (!payload) return NextResponse.json({ error: "Invalid payload." }, { status: 400 });
  const { data, error } = await auth.supabase.from(config.table).insert(payload).select("*").single();
  if (error) return NextResponse.json({ error: "Unable to create resource." }, { status: 400 });
  return NextResponse.json({ data }, { status: 201 });
}

export async function PATCH(request: Request, context: { params: Promise<{ resource: string }> }) {
  const { resource } = await context.params;
  const config = getResource(resource);
  if (!config?.writable) return NextResponse.json({ error: "Resource is not writable." }, { status: 403 });
  const auth = await requireResource(resource, true);
  if (!auth.allowed) return NextResponse.json({ error: "Forbidden." }, { status: 403 });
  const url = new URL(request.url);
  const id = url.searchParams.get("id");
  if (!id) return NextResponse.json({ error: "Missing id." }, { status: 400 });
  const payload = cleanPayload(await request.json());
  if (!payload) return NextResponse.json({ error: "Invalid payload." }, { status: 400 });
  const { data, error } = await auth.supabase.from(config.table).update(payload).eq("id", id).select("*").single();
  if (error) return NextResponse.json({ error: "Unable to update resource." }, { status: 400 });
  return NextResponse.json({ data });
}

export async function DELETE(request: Request, context: { params: Promise<{ resource: string }> }) {
  const { resource } = await context.params;
  const config = getResource(resource);
  if (!config?.writable || !config.deletable) return NextResponse.json({ error: "Resource deletion is not permitted." }, { status: 403 });
  const auth = await requireResource(resource, true);
  if (!auth.allowed) return NextResponse.json({ error: "Forbidden." }, { status: 403 });
  const id = new URL(request.url).searchParams.get("id");
  if (!id) return NextResponse.json({ error: "Missing id." }, { status: 400 });
  const { error } = await auth.supabase.from(config.table).delete().eq("id", id);
  if (error) return NextResponse.json({ error: "Unable to delete resource." }, { status: 400 });
  return NextResponse.json({ ok: true });
}
