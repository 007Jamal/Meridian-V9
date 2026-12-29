import { adminUnverifiedOperation } from "@/lib/admin-unverified-operation";

export const runtime = "nodejs";

const unavailable = "The generic project API is unavailable until project ownership, activation, assignment, audit and RLS contracts are verified.";

export async function GET() { return adminUnverifiedOperation("projects.view", unavailable); }

export async function POST() { return adminUnverifiedOperation("projects.create", unavailable); }

export async function PATCH() { return adminUnverifiedOperation("projects.edit", unavailable); }
