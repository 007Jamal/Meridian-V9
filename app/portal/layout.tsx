import type { Metadata } from "next";
import { redirect } from "next/navigation";
import PortalShell from "@/components/portal/PortalShell";
import { createClient } from "@/lib/supabase/server";

export const metadata: Metadata = {
  title: "Client Portal | Meridian Solutions",
  description: "A secure workspace for Meridian Solutions clients to follow projects, documents, messages and payments.",
  robots: { index: false, follow: false },
};

export default async function PortalLayout({ children }: { children: React.ReactNode }) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();

  if (!user) redirect("/login?next=/portal");

  const [{ data: profile }, { count: unreadNotifications }] = await Promise.all([
    supabase.from("profiles").select("full_name").eq("id", user.id).maybeSingle(),
    supabase.from("notifications").select("id", { count: "exact", head: true }).eq("recipient_id", user.id).is("read_at", null).is("dismissed_at", null),
  ]);

  return <PortalShell name={profile?.full_name || user.email?.split("@")[0] || "Client"} unreadNotifications={unreadNotifications ?? 0}>{children}</PortalShell>;
}
