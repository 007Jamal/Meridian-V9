import { adminUnverifiedOperation } from "@/lib/admin-unverified-operation";

export const runtime = "nodejs";

const unavailable = "Support writes require verified client scope, status, communication, audit and notification transactions.";

export async function GET() { return adminUnverifiedOperation("clients.manage", "The generic support API is unavailable until its client scope and read projection are verified."); }
export async function POST() { return adminUnverifiedOperation("clients.manage", unavailable); }
export async function PATCH() { return adminUnverifiedOperation("clients.manage", unavailable); }
