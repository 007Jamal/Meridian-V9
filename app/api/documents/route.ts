import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { cleanWritePayload, boundedInt } from "@/lib/request-utils";

export const runtime = "nodejs";
const MAX_BYTES = 20 * 1024 * 1024;
const ALLOWED_BUCKETS = new Set(["client-documents", "project-files", "resources", "generated-documents"]);
const ALLOWED = new Set(["application/pdf", "image/jpeg", "image/png", "image/webp", "text/plain", "application/vnd.openxmlformats-officedocument.wordprocessingml.document", "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"]);

async function getUser() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  return { supabase, user };
}

export async function GET(request: Request) {
  const { supabase, user } = await getUser();
  if (!user) return NextResponse.json({ error: "Unauthorized." }, { status: 401 });
  const url = new URL(request.url);
  const limit = boundedInt(url.searchParams.get("limit"), 50, 1, 100);
  const query = url.searchParams.get("q");
  let builder = supabase.from("documents").select("*").order("created_at", { ascending: false }).limit(limit);
  if (query) builder = builder.or(`title.ilike.%${query}%,document_number.ilike.%${query}%`);
  const { data, error } = await builder;
  if (error) return NextResponse.json({ error: "Unable to load documents." }, { status: 400 });
  return NextResponse.json({ data: data ?? [] });
}

export async function POST(request: Request) {
  const { supabase, user } = await getUser();
  if (!user) return NextResponse.json({ error: "Unauthorized." }, { status: 401 });
  const contentType = request.headers.get("content-type") || "";
  if (!contentType.includes("multipart/form-data")) return NextResponse.json({ error: "multipart/form-data is required." }, { status: 415 });
  const form = await request.formData();
  const file = form.get("file");
  if (!(file instanceof File)) return NextResponse.json({ error: "File is required." }, { status: 400 });
  if (file.size <= 0 || file.size > MAX_BYTES) return NextResponse.json({ error: "File exceeds the 20MB limit." }, { status: 400 });
  if (!ALLOWED.has(file.type)) return NextResponse.json({ error: "File type is not allowed." }, { status: 415 });
  const bucket = String(form.get("bucket") || "client-documents");
  if (!ALLOWED_BUCKETS.has(bucket)) return NextResponse.json({ error: "Storage bucket is not allowed." }, { status: 403 });
  const path = `${user.id}/${crypto.randomUUID()}-${file.name.replace(/[^a-zA-Z0-9._-]/g, "_")}`;
  const { error: uploadError } = await supabase.storage.from(bucket).upload(path, file, { contentType: file.type, upsert: false });
  if (uploadError) return NextResponse.json({ error: "Unable to store file." }, { status: 400 });
  const metadata = { filename: file.name, size: file.size, mime_type: file.type, upload_status: "stored" };
  const documentPayload = cleanWritePayload({
    title: String(form.get("title") || file.name),
    description: form.get("description") ? String(form.get("description")) : null,
    document_type: form.get("document_type") ? String(form.get("document_type")) : "Project",
    visibility: form.get("visibility") ? String(form.get("visibility")) : "Client",
    status: "active",
    metadata,
    created_by: user.id,
  }, ["created_by"]);
  const { data: media, error: mediaError } = await supabase.from("media_files").insert({ storage_bucket: bucket, storage_path: path, original_filename: file.name, display_name: file.name, mime_type: file.type, file_size: file.size, file_category: "Document", owner_type: "profile", owner_id: user.id, visibility: documentPayload?.visibility || "Client", status: "active", uploaded_by: user.id, metadata }).select("id").single();
  if (mediaError || !media) { await supabase.storage.from(bucket).remove([path]); return NextResponse.json({ error: "Unable to register file." }, { status: 400 }); }
  const { data, error } = await supabase.from("documents").insert({ ...documentPayload, media_file_id: media.id, owner_profile_id: user.id }).select("*").single();
  if (error) { await supabase.storage.from(bucket).remove([path]); return NextResponse.json({ error: "Unable to create document." }, { status: 400 }); }
  return NextResponse.json({ data }, { status: 201 });
}
