import type { Metadata } from "next";
import AuthFrame from "@/components/auth/AuthFrame";
import AccountRecoveryForm from "@/components/auth/AccountRecoveryForm";
import { protectedMetadata } from "@/lib/seo";

export const metadata: Metadata = { ...protectedMetadata, title: "Your invitation | Meridian Solutions", referrer: "no-referrer" };
export const dynamic = "force-dynamic";
export default async function InvitePage({ params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  return <AuthFrame title="Welcome to Meridian" description="Confirm your invitation to access your workspace."><AccountRecoveryForm mode="invite" token={token} /></AuthFrame>;
}
