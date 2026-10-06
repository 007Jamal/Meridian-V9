import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";

export async function POST(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { data: profile } = await supabase.from("profiles").select("role").eq("id", user.id).maybeSingle();
  const [{ data: rp }, { data: grant }] = await Promise.all([
    supabase.from("role_permissions").select("permission_key").eq("role_key", profile?.role ?? "").eq("permission_key", "finance.manage").maybeSingle(),
    supabase.from("permission_grants").select("id").eq("user_id", user.id).eq("permission_key", "finance.manage").eq("scope_type", "global").is("revoked_at", null).or(`expires_at.is.null,expires_at.gt.${new Date().toISOString()}`).maybeSingle(),
  ]);
  if (!rp && !grant) return NextResponse.json({ error: "Finance permission required" }, { status: 403 });

  const { data: session } = await supabase.auth.getSession();
  const token = session.session?.access_token;
  if (!token) return NextResponse.json({ error: "Session unavailable" }, { status: 401 });

  const response = await fetch(`${process.env.NEXT_PUBLIC_SUPABASE_URL}/functions/v1/generate-invoice-document`, {
    method: "POST",
    headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
    body: JSON.stringify({ invoice_id: id }),
  });
  const body = await response.json().catch(() => ({ error: "Invoice generation failed" }));
  return NextResponse.json(body, { status: response.status });
}
