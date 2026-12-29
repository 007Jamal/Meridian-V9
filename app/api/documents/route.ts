import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { unverifiedOperationResponse } from "@/lib/unverified-operation-response";

export const runtime = "nodejs";

async function authenticatedUser() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  return user;
}

async function unavailable() {
  if (!await authenticatedUser()) return NextResponse.json({ error: "Unauthorized." }, { status: 401 });
  return unverifiedOperationResponse("Document listing and upload are unavailable until file scope and storage policies are verified.");
}

export async function GET() {
  return unavailable();
}

export async function POST() {
  return unavailable();
}
