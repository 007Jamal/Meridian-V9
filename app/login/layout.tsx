import type { Metadata } from "next";
import { protectedMetadata } from "@/lib/seo";

export const metadata: Metadata = {
  ...protectedMetadata,
  title: "Sign In | Meridian Solutions",
  description: "Secure magic-link access to the Meridian Solutions client portal.",
};

export default function LoginLayout({ children }: { children: React.ReactNode }) {
  return children;
}
