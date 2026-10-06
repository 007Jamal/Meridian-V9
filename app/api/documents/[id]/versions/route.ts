import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { cleanWritePayload, boundedInt } from "@/lib/request-utils";

export const runtime = "nodejs";

async function auth() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  return { supabase, user };
}

export async function GET(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { supabase, user } = await auth();
  if (!user) return NextResponse.json({ error: "Unauthorized." }, { status: 401 });
  const { id } = await params;
  const limit = boundedInt(new URL(request.url).searchParams.get("limit"), 50, 1, 100);
  const { data, error } = await supabase
    .from("document_versions")
    .select("*")
    .eq("document_id", id)
    .order("version_number", { ascending: false })
    .limit(limit);
  if (error) return NextResponse.json({ error: "Unable to load document versions." }, { status: 400 });
  return NextResponse.json({ data: data ?? [] });
}

export async function POST(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { supabase, user } = await auth();
  if (!user) return NextResponse.json({ error: "Unauthorized." }, { status: 401 });
  const { id } = await params;
  const body = await request.json().catch(() => null) as Record<string, unknown> | null;
  if (!body) return NextResponse.json({ error: "Invalid request." }, { status: 400 });

  const { data: document } = await supabase.from("documents").select("id,version_number,media_file_id").eq("id", id).maybeSingle();
  if (!document) return NextResponse.json({ error: "Document not found." }, { status: 404 });

  const versionNumber = Number(body.version_number ?? Number(document.version_number || 1) + 1);
  if (!Number.isInteger(versionNumber) || versionNumber < 1 || versionNumber > 10000) {
    return NextResponse.json({ error: "Invalid version number." }, { status: 400 });
  }

  const payload = cleanWritePayload(body, ["document_id", "created_by", "version_number"]);
  if (!payload) return NextResponse.json({ error: "Invalid version payload." }, { status: 400 });
  const { data, error } = await supabase.from("document_versions").insert({
    ...payload,
    document_id: id,
    version_number: versionNumber,
    created_by: user.id,
  }).select("*").single();
  if (error) return NextResponse.json({ error: "Unable to create document version." }, { status: 400 });

  const { error: updateError } = await supabase.from("documents").update({
    version_number: versionNumber,
    media_file_id: payload.media_file_id ?? document.media_file_id,
  }).eq("id", id);
  if (updateError) return NextResponse.json({ error: "Version created but document head could not be updated." }, { status: 409 });
  return NextResponse.json({ data }, { status: 201 });
}
