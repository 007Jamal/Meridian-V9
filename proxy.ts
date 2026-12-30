import { NextResponse, type NextRequest } from "next/server";
import { isPublicListPath, publicListCacheControl } from "@/lib/public-route-cache";
import { updateSession } from "@/lib/supabase/proxy";

export async function proxy(request: NextRequest) {
  const cacheControl = publicListCacheControl(request.nextUrl.pathname, request.nextUrl.search);
  if (cacheControl) {
    const response = NextResponse.next();
    response.headers.set("Cache-Control", cacheControl);
    return response;
  }
  if (isPublicListPath(request.nextUrl.pathname)) return NextResponse.next();
  return await updateSession(request);
}

export const config = {
  // Only contexts that actually carry an authenticated server session need a refreshed
  // Supabase cookie: the /portal and /admin Server Components (they cannot write cookies
  // themselves) and the API surface. Public marketing pages are static/ISR and do not read
  // the session, so excluding them removes a Supabase round-trip from every public request
  // and keeps those responses CDN-cacheable. The auth callback creates its own client.
  matcher: ["/portal/:path*", "/admin/:path*", "/api/:path*", "/blog", "/portfolio"],
};
