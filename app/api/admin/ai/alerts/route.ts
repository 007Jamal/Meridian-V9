import { adminUnverifiedOperation } from "@/lib/admin-unverified-operation";

export const runtime = "nodejs";
const message = "AI alerts are unavailable until usage accounting, acknowledgement and audit controls are verified.";
export async function GET() { return adminUnverifiedOperation("ai.view", message); }
export async function PATCH() { return adminUnverifiedOperation("ai.manage", message); }
