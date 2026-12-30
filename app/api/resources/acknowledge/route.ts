import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { unverifiedOperationResponse } from "@/lib/unverified-operation-response";

export const runtime = "nodejs";

export async function POST() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "Unauthorized." }, { status: 401 });
  return unverifiedOperationResponse("Acknowledgements are unavailable until current-version and audience authorization are handled by a verified transaction.");
}
