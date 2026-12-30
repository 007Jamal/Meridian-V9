import { NextResponse } from "next/server";

export function unverifiedOperationResponse(message: string) {
  return NextResponse.json(
    { error: message },
    { status: 410, headers: { "Cache-Control": "private, no-store" } },
  );
}
