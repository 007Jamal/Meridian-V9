import { NextResponse } from "next/server";
import { getResource, requireResource } from "@/lib/admin-api";

export const runtime = "nodejs";

async function unavailable(resource: string, write: boolean) {
  const auth = await requireResource(resource, write);
  const headers = { "Cache-Control": "private, no-store" };
  if (!auth.user) return NextResponse.json({ error: "Authentication required." }, { status: 401, headers });
  if (!auth.allowed) return NextResponse.json({ error: "Forbidden." }, { status: 403, headers });
  return NextResponse.json({ error: "Generic resource access is unavailable until a dedicated scope and workflow contract is verified." }, { status: 410, headers });
}

export async function GET(_request: Request, context: { params: Promise<{ resource: string }> }) {
  const { resource } = await context.params;
  if (!getResource(resource)) return NextResponse.json({ error: "Unknown resource." }, { status: 404, headers: { "Cache-Control": "private, no-store" } });
  return unavailable(resource, false);
}

export async function POST(_request: Request, context: { params: Promise<{ resource: string }> }) {
  const { resource } = await context.params;
  if (!getResource(resource)) return NextResponse.json({ error: "Unknown resource." }, { status: 404, headers: { "Cache-Control": "private, no-store" } });
  return unavailable(resource, true);
}

export async function PATCH(_request: Request, context: { params: Promise<{ resource: string }> }) {
  const { resource } = await context.params;
  if (!getResource(resource)) return NextResponse.json({ error: "Unknown resource." }, { status: 404, headers: { "Cache-Control": "private, no-store" } });
  return unavailable(resource, true);
}

export async function DELETE(_request: Request, context: { params: Promise<{ resource: string }> }) {
  const { resource } = await context.params;
  if (!getResource(resource)) return NextResponse.json({ error: "Unknown resource." }, { status: 404, headers: { "Cache-Control": "private, no-store" } });
  return unavailable(resource, true);
}
