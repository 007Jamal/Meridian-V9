import { adminUnverifiedOperation } from "@/lib/admin-unverified-operation";

export const runtime = "nodejs";
const message = "HR operations are unavailable until employee, contractor, department and audit contracts are verified.";

export async function GET() { return adminUnverifiedOperation("hr.view", message); }
export async function POST() { return adminUnverifiedOperation("hr.manage", message); }
export async function PATCH() { return adminUnverifiedOperation("hr.manage", message); }
