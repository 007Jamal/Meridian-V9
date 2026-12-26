import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";
import { getSupabasePublicEnv } from "@/lib/supabase/env";

/**
 * Refreshes the Supabase session for the incoming request and writes any rotated
 * auth cookies onto the outgoing response.
 *
 * Runs from the root `proxy.ts` (Next.js 16's middleware entrypoint). Keep the
 * `getClaims()` call first and do not run logic between client creation and the
 * claim check — Supabase's SSR guidance depends on that ordering.
 */
export async function updateSession(request: NextRequest) {
  let supabaseResponse = NextResponse.next({ request });

  let url: string;
  let key: string;
  try {
    ({ url, key } = getSupabasePublicEnv());
  } catch (error) {
    // A missing/misconfigured key must not take the whole site down. Surface it in
    // logs and continue; individual routes still enforce their own auth checks.
    console.error(
      "[supabase/proxy] session refresh skipped:",
      error instanceof Error ? error.message : error,
    );
    return supabaseResponse;
  }

  const supabase = createServerClient(url, key, {
    cookies: {
      getAll() {
        return request.cookies.getAll();
      },
      setAll(cookiesToSet) {
        cookiesToSet.forEach(({ name, value }) => request.cookies.set(name, value));

        supabaseResponse = NextResponse.next({ request });

        cookiesToSet.forEach(({ name, value, options }) =>
          supabaseResponse.cookies.set(name, value, options),
        );
      },
    },
  });

  try {
    await supabase.auth.getClaims();
  } catch (error) {
    console.error(
      "[supabase/proxy] session refresh failed:",
      error instanceof Error ? error.message : error,
    );
  }

  return supabaseResponse;
}
