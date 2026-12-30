import type { Metadata } from "next";
import { protectedMetadata } from "@/lib/seo";

export const metadata: Metadata = {
  ...protectedMetadata,
  title: "Sign In | Meridian Solutions",
  description: "Secure access to your Meridian Solutions workspace.",
};

export default function LoginLayout({ children }: { children: React.ReactNode }) {
  return children;
}
