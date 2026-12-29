import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { protectedMetadata } from "@/lib/seo";
import { getAdminSession } from "@/lib/admin-core";

export const metadata: Metadata = {
  ...protectedMetadata,
  title: "Administration | Meridian Solutions",
};

/**
 * Authentication backstop for the whole /admin segment.
 *
 * Individual pages remain responsible for asserting the specific permission they need
 * (e.g. finance-only staff must keep working), so this layout deliberately checks
 * identity only — never a blanket permission.
 */
export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  const { user } = await getAdminSession();
  if (!user) redirect("/login?next=/admin");
  return children;
}
