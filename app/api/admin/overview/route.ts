import { NextResponse } from "next/server";
import { getAdminOverview, requireAdminAccess } from "@/lib/admin-core";

export const runtime = "nodejs";
const privateHeaders = { "Cache-Control": "private, no-store" };

export async function GET() {
  const access = await requireAdminAccess();
  if (!access.allowed) return NextResponse.json({ error: "Forbidden." }, { status: 403, headers: privateHeaders });
  try {
    const counts = await getAdminOverview(access.supabase);
    return NextResponse.json({ counts }, { headers: privateHeaders });
  } catch {
    return NextResponse.json({ error: "Admin overview is unavailable." }, { status: 503, headers: privateHeaders });
  }
}
