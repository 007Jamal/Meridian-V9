import { userUnverifiedOperation } from "@/lib/admin-unverified-operation";

export const runtime = "nodejs";
const message = "Notification actions are unavailable until recipient scope and delivery-state transitions are verified.";

export async function GET() { return userUnverifiedOperation(message); }
export async function PATCH() { return userUnverifiedOperation(message); }
