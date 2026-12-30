import { adminUnverifiedOperation } from "@/lib/admin-unverified-operation";

export const runtime = "nodejs";
export async function GET() {
  return adminUnverifiedOperation("projects.view", "Generic project operations are unavailable until scoped project, task and audit contracts are verified.");
}
export async function POST() {
  return adminUnverifiedOperation("projects.edit", "Project operation writes are unavailable until scoped project, task and audit contracts are verified.");
}
export async function PATCH() {
  return adminUnverifiedOperation("projects.edit", "Project operation writes are unavailable until scoped project, task and audit contracts are verified.");
}
export async function DELETE() {
  return adminUnverifiedOperation("projects.edit", "Project operation writes are unavailable until scoped project, task and audit contracts are verified.");
}
