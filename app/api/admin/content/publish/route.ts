import { NextResponse } from "next/server";
import { requireAdminAccess } from "@/lib/admin-core";
import { unverifiedOperationResponse } from "@/lib/unverified-operation-response";

export const runtime = "nodejs";

export async function POST() {
  const { user, allowed } = await requireAdminAccess("content.publish");
  if (!user) return NextResponse.json({ error: "Unauthorized." }, { status: 401 });
  if (!allowed) return NextResponse.json({ error: "Publishing permission required." }, { status: 403 });
  return unverifiedOperationResponse("Content publication is unavailable until the versioned review, consent and audit workflow is verified.");
}
