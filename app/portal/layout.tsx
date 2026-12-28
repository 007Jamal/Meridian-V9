import type { Metadata } from "next";
import { redirect } from "next/navigation";
import PortalShell from "@/components/portal/PortalShell";
import { getPortalAccess } from "@/lib/portal-access";

export const metadata: Metadata = {
  title: "Client Portal | Meridian Solutions",
  description: "A secure workspace for Meridian Solutions clients to follow projects, documents, messages and payments.",
  robots: { index: false, follow: false },
};

export default async function PortalLayout({ children }: { children: React.ReactNode }) {
  const { supabase, user, profile, allowed } = await getPortalAccess();
  if (!user) redirect("/login?next=/portal");
  if (!allowed) redirect("/auth/complete");
  const { count: unreadNotifications } = await supabase.from("notifications").select("id", { count: "exact", head: true }).eq("recipient_id", user.id).is("read_at", null).is("dismissed_at", null);

  return <PortalShell name={profile?.full_name || user.email?.split("@")[0] || "Client"} unreadNotifications={unreadNotifications ?? 0}>{children}</PortalShell>;
}
