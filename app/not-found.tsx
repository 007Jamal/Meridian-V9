import type { Metadata } from "next";
import Header from "@/components/Header";
import Footer from "@/components/Footer";
import CookieBanner from "@/components/CookieBanner";
import NotFoundContent from "@/components/NotFoundContent";

export const metadata: Metadata = {
  title: "Page Not Found | Meridian Solutions",
  description: "The page you requested could not be found on Meridian Solutions.",
  robots: { index: false, follow: true },
};

/**
 * Global fallback for unmatched URLs (e.g. a typo or an old link).
 * Adds the public site chrome, which root-level 404s would otherwise lack.
 */
export default function NotFound() {
  return (
    <>
      <Header />
      <main>
        <NotFoundContent />
      </main>
      <Footer />
      <CookieBanner />
    </>
  );
}
