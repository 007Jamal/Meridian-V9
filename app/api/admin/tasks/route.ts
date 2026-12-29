import { adminUnverifiedOperation } from "@/lib/admin-unverified-operation";

export const runtime = "nodejs";

export async function POST() {
  return adminUnverifiedOperation("tasks.create", "Task writes are unavailable until project membership, assignment scope and audit behavior are verified.");
}

export async function PATCH() {
  return adminUnverifiedOperation("projects.edit", "Task writes are unavailable until project membership, assignment scope and audit behavior are verified.");
}
