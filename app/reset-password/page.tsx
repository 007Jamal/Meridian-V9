import type { Metadata } from "next";
import AuthFrame from "@/components/auth/AuthFrame";
import AccountRecoveryForm from "@/components/auth/AccountRecoveryForm";
import { protectedMetadata } from "@/lib/seo";

export const metadata: Metadata = { ...protectedMetadata, title: "Choose a password | Meridian Solutions" };
export default function ResetPasswordPage() {
  return <AuthFrame title="Choose your password" description="Save a password for your Meridian account."><AccountRecoveryForm mode="reset" /></AuthFrame>;
}
