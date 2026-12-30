import { userUnverifiedOperation } from "@/lib/admin-unverified-operation";

export const runtime = "nodejs";
const message = "Communication operations are unavailable until conversation membership, message visibility and notification delivery contracts are verified.";

export async function GET() { return userUnverifiedOperation(message); }
export async function POST() { return userUnverifiedOperation(message); }
export async function PATCH() { return userUnverifiedOperation(message); }
export async function DELETE() { return userUnverifiedOperation(message); }
