import { adminUnverifiedOperation } from "@/lib/admin-unverified-operation";

export const runtime = "nodejs";
export async function POST() {
  return adminUnverifiedOperation("communication.manage", "Channel membership changes are unavailable until department, project and audit scope is verified.");
}
export async function DELETE() {
  return adminUnverifiedOperation("communication.manage", "Channel membership changes are unavailable until department, project and audit scope is verified.");
}
