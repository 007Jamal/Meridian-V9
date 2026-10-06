import { revalidatePath, revalidateTag } from "next/cache";
import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";

export const runtime = "nodejs";
const CONFIG: Record<string, { table: string; publishStates: string[] }> = {
  services: { table: "services", publishStates: ["published", "draft"] },
  portfolio: { table: "portfolio_projects", publishStates: ["published", "draft", "archived"] },
  blog: { table: "blog_posts", publishStates: ["published", "draft"] },
  testimonials: { table: "testimonials", publishStates: ["published", "approved", "rejected", "draft"] },
  team: { table: "team_profiles", publishStates: ["published", "draft"] },
  faqs: { table: "faqs", publishStates: ["published", "draft"] },
  announcements: { table: "announcements", publishStates: ["published", "draft", "inactive"] },
};

export async function POST(request: Request) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "Unauthorized." }, { status: 401 });
  const { data: profile } = await supabase.from("profiles").select("role,employment_status").eq("id", user.id).maybeSingle();
  if (!profile || profile.employment_status !== "active") return NextResponse.json({ error: "Forbidden." }, { status: 403 });
  const elevated = profile.role === "founder" || profile.role === "ceo";
  if (!elevated) {
    const { data: permission } = await supabase.from("role_permissions").select("permission_key").eq("role_key", profile.role).eq("permission_key", "content.publish").maybeSingle();
    const { data: grant } = await supabase.from("permission_grants").select("id").eq("user_id", user.id).eq("permission_key", "content.publish").eq("scope_type", "global").is("revoked_at", null).or(`expires_at.is.null,expires_at.gt.${new Date().toISOString()}`).maybeSingle();
    if (!permission && !grant) return NextResponse.json({ error: "Publishing permission required." }, { status: 403 });
  }
  const body = await request.json().catch(() => null) as { resource?: string; id?: string; status?: string } | null;
  const config = body?.resource ? CONFIG[body.resource] : null;
  if (!config || !body?.id || !body.status || !config.publishStates.includes(body.status)) return NextResponse.json({ error: "Invalid publishing request." }, { status: 400 });
  const patch: Record<string, unknown> = { status: body.status, updated_at: new Date().toISOString() };
  if (body.status === "published") patch.published_at = new Date().toISOString();
  const { data, error } = await supabase.from(config.table).update(patch).eq("id", body.id).select("*").single();
  if (error) return NextResponse.json({ error: "Unable to publish content." }, { status: 400 });

  if (body.resource === "blog") {
    revalidateTag("public-blog-posts", "max");
    revalidatePath("/blog");
    if (typeof data?.slug === "string") revalidatePath(`/blog/${data.slug}`);
  }
  if (body.resource === "portfolio") {
    revalidateTag("public-portfolio-projects", "max");
    revalidatePath("/portfolio");
    if (typeof data?.slug === "string") revalidatePath(`/portfolio/${data.slug}`);
  }

  return NextResponse.json({ data });
}
