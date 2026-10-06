import type { Metadata } from "next";
import { protectedMetadata } from "@/lib/seo";

export const metadata: Metadata = {
  ...protectedMetadata,
  title: "Administration | Meridian Solutions",
};

export default function AdminLayout({ children }: { children: React.ReactNode }) {
  return children;
}
