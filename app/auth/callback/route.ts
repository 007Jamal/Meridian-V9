import { createServerClient } from "@supabase/ssr";
import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import { safeNextPath } from "@/lib/auth/safe-next";
import { getSupabasePublicEnv } from "@/lib/supabase/env";

export const runtime = "nodejs";

type EmailOtpType = "signup" | "invite" | "magiclink" | "recovery" | "email_change" | "email";

const EMAIL_OTP_TYPES = new Set<EmailOtpType>([
  "signup",
  "invite",
  "magiclink",
  "recovery",
  "email_change",
  "email",
]);

/**
 * Completes the passwordless sign-in handoff.
 *
 * Primary path: Supabase verifies the emailed token and redirects here with `?code=`,
 * which we exchange for a session (PKCE).
 * Fallback path: custom email templates may link straight here with `?token_hash=&type=`,
 * which we verify with `verifyOtp`.
 *
 * Auth cookies are written BOTH through `cookies()` and directly onto the redirect
 * response. The response-bound write is what guarantees the browser actually receives
 * the new session even when the framework does not merge `cookies()` mutations into a
 * manually constructed `NextResponse`.
 */
export async function GET(request: Request) {
  const requestUrl = new URL(request.url);
  const code = requestUrl.searchParams.get("code");
  const tokenHash = requestUrl.searchParams.get("token_hash");
  const otpType = requestUrl.searchParams.get("type");
  const origin = requestUrl.origin;

  const cookieStore = await cookies();
  // `next` arrives either as a legacy query param or, preferably, a short-lived cookie.
  // Supabase's redirect allow-list matches the URL EXACTLY, so appending "?next=..." to
  // emailRedirectTo makes the match fail and Supabase silently falls back to the Site URL —
  // sending the magic link to the wrong origin and breaking the PKCE exchange.
  const safeNext = safeNextPath(
    requestUrl.searchParams.get("next") ?? cookieStore.get("meridian_auth_next")?.value ?? null,
  );

  const clearNextCookie = (response: NextResponse) => {
    response.cookies.set("meridian_auth_next", "", { path: "/", maxAge: 0 });
    return response;
  };

  const redirectWith = (pathname: string, params: Record<string, string> = {}) => {
    const url = new URL(pathname, origin);
    for (const [name, value] of Object.entries(params)) url.searchParams.set(name, value);
    return clearNextCookie(NextResponse.redirect(url));
  };

  // Supabase redirects back with `error` / `error_description` when the link itself
  // is invalid or expired (e.g. already used, tampered, or the user was deleted).
  const providerError = requestUrl.searchParams.get("error");
  if (providerError) {
    console.warn("[auth/callback] provider error", {
      error: providerError,
      description: requestUrl.searchParams.get("error_description"),
    });
    return redirectWith("/login", { error: "auth_callback" });
  }

  if (!code && !tokenHash) {
    return redirectWith("/login", { error: "auth_callback" });
  }

  let supabaseUrl: string;
  let supabaseKey: string;
  try {
    ({ url: supabaseUrl, key: supabaseKey } = getSupabasePublicEnv());
  } catch (error) {
    console.error(
      "[auth/callback] missing Supabase configuration:",
      error instanceof Error ? error.message : error,
    );
    return redirectWith("/login", { error: "auth_config" });
  }

  const response = NextResponse.redirect(new URL(safeNext, origin));
  clearNextCookie(response);

  const supabase = createServerClient(supabaseUrl, supabaseKey, {
    cookies: {
      getAll() {
        return cookieStore.getAll();
      },
      setAll(cookiesToSet) {
        cookiesToSet.forEach(({ name, value, options }) => {
          try {
            cookieStore.set(name, value, options);
          } catch {
            // Route handlers can normally set cookies; ignore if the runtime refuses
            // since the response-bound write below still persists the session.
          }
        });
        cookiesToSet.forEach(({ name, value, options }) => response.cookies.set(name, value, options));
      },
    },
  });

  try {
    const result = code
      ? await supabase.auth.exchangeCodeForSession(code)
      : await supabase.auth.verifyOtp({
          token_hash: tokenHash as string,
          type: (EMAIL_OTP_TYPES.has(otpType as EmailOtpType) ? otpType : "magiclink") as EmailOtpType,
        });

    if (result.error) {
      console.warn("[auth/callback] exchange failed", {
        message: result.error.message,
        status: result.error.status,
      });
      return redirectWith("/login", { error: "auth_callback" });
    }
  } catch (error) {
    console.warn("[auth/callback] exchange threw", {
      message: error instanceof Error ? error.message : "unknown",
    });
    return redirectWith("/login", { error: "auth_callback" });
  }

  return response;
}
