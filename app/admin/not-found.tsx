import type { Metadata } from "next";
import NotFoundContent from "@/components/NotFoundContent";

export const metadata: Metadata = {
  title: "Not Found | Administration",
  robots: { index: false, follow: false },
};

/**
 * 404 for the admin area. The /admin layout supplies the authentication backstop,
 * so this renders the body only — and keeps public header/footer chrome out of admin.
 */
export default function AdminNotFound() {
  return (
    <NotFoundContent
      title="We couldn't find that record."
      message="This client, project, invoice or page may have been removed, or you may not have permission to view it."
      homeHref="/admin"
      homeLabel="Back to admin"
      secondaryHref="/admin/support"
      secondaryLabel="Open support"
    />
  );
}
