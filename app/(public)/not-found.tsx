import type { Metadata } from "next";
import NotFoundContent from "@/components/NotFoundContent";

export const metadata: Metadata = {
  title: "Page Not Found | Meridian Solutions",
  robots: { index: false, follow: true },
};

/**
 * 404 for content inside the public site (a missing blog/portfolio/service slug).
 * The (public) layout already supplies Header + Footer, so this renders the body only.
 */
export default function PublicNotFound() {
  return <NotFoundContent />;
}
