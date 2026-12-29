import type { Metadata } from "next";
import NotFoundContent from "@/components/NotFoundContent";

export const metadata: Metadata = {
  title: "Not Found | Client Portal",
  robots: { index: false, follow: false },
};

/**
 * 404 for the client portal. The /portal layout supplies PortalShell, so this renders
 * the body only — and keeps public header/footer chrome out of the portal.
 */
export default function PortalNotFound() {
  return (
    <NotFoundContent
      title="We couldn't find that."
      message="This project, invoice, message or document may have been removed, or your account may not have access to it."
      homeHref="/portal"
      homeLabel="Back to dashboard"
      secondaryHref="/portal/support"
      secondaryLabel="Contact support"
    />
  );
}
