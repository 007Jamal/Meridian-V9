import { NextResponse } from "next/server";
import { getPortalAccess } from "@/lib/portal-access";

export const runtime = "nodejs";

function json(body: unknown, status = 200) {
  return NextResponse.json(body, { status, headers: { "Cache-Control": "private, no-store" } });
}

export async function GET() {
  try {
    const { supabase, user, allowed } = await getPortalAccess();
    if (!user || !allowed) return json({ error: "Account access is unavailable." }, 401);
    const { count, error } = await supabase.from("notifications").select("id", { count: "exact", head: true }).eq("recipient_id", user.id).is("read_at", null).is("dismissed_at", null);
    if (error || !Number.isSafeInteger(count) || (count ?? -1) < 0) return json({ error: "Notification count is unavailable." }, 503);
    return json({ count });
  } catch {
    return json({ error: "Notification count is unavailable." }, 503);
  }
}
