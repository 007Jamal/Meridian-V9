import { adminUnverifiedOperation } from "@/lib/admin-unverified-operation";

export const runtime = "nodejs";
const message = "AI settings are unavailable until provider, usage, balance and audit controls are verified.";

export async function GET() { return adminUnverifiedOperation("ai.view", message); }
export async function PATCH() { return adminUnverifiedOperation("ai.manage", message); }
