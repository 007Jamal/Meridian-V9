import { userUnverifiedOperation } from "@/lib/admin-unverified-operation";

export const runtime = "nodejs";
const message = "Notification preferences are unavailable until supported channels, consent and delivery contracts are verified.";

export async function GET() { return userUnverifiedOperation(message); }
export async function PATCH() { return userUnverifiedOperation(message); }
