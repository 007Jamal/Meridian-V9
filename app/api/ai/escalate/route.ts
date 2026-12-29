import { userUnverifiedOperation } from "@/lib/admin-unverified-operation";

export const runtime = "nodejs";

export async function POST() {
  return userUnverifiedOperation("AI escalation is unavailable until conversation ownership, support handoff and notification delivery are verified.");
}
