import type { Metadata } from "next";
import AuthFrame from "@/components/auth/AuthFrame";
import AccountRecoveryForm from "@/components/auth/AccountRecoveryForm";
import { protectedMetadata } from "@/lib/seo";

export const metadata: Metadata = { ...protectedMetadata, title: "Recover your account | Meridian Solutions" };
export default function ForgotPasswordPage() {
  return <AuthFrame title="Reset your password" description="Enter your account email to request a password reset link."><AccountRecoveryForm mode="forgot" /></AuthFrame>;
}
