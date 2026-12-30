import { createServerClient } from "@supabase/ssr";
import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import { authRequestUrl } from "@/lib/auth-completion";
import { authNextCookieName, safeRedirectPath, savedAuthNext } from "@/lib/auth-navigation";
import { getSupabasePublicEnv } from "@/lib/supabase/env";

export const runtime = "nodejs";
type EmailOtpType = "signup" | "magiclink" | "recovery" | "email_change" | "email";
const otpTypes = new Set<EmailOtpType>(["signup", "magiclink", "recovery", "email_change", "email"]);

export async function GET(request: Request) {
  const url = authRequestUrl(request);
  const store = await cookies();
  const code = url.searchParams.get("code");
  const hash = url.searchParams.get("token_hash");
  const type = url.searchParams.get("type");
  const next = safeRedirectPath(url.searchParams.get("next")) ?? savedAuthNext(store.get(authNextCookieName)?.value);
  const completion = new URL("/auth/complete", url.origin);
  if (next) completion.searchParams.set("next", next);
  const response = NextResponse.redirect(completion);
  response.cookies.set(authNextCookieName, "", { path: "/", maxAge: 0, sameSite: "lax", secure: url.protocol === "https:" });
  const fail = (reason = "auth_callback") => {
    response.headers.set("Location", new URL("/login?error=" + reason, url.origin).href);
    return response;
  };
  if (url.searchParams.has("error") || Boolean(code) === Boolean(hash)) return fail();
  if (hash && (hash.length > 2048 || !type)) return fail();
  // Invitations are redeemed only after the explicit acceptance button.
  if (hash && type === "invite") {
    response.headers.set("Location", new URL("/invite/" + encodeURIComponent(hash), url.origin).href);
    return response;
  }
  if (hash && !otpTypes.has(type as EmailOtpType)) return fail();
  if (hash && type === "recovery") {
    completion.searchParams.set("next", "/reset-password");
    response.headers.set("Location", completion.href);
  }
  let env: { url: string; key: string };
  try { env = getSupabasePublicEnv(); } catch { return fail("auth_config"); }
  const supabase = createServerClient(env.url, env.key, {
    cookies: {
      getAll: () => store.getAll(),
      setAll(values) {
        for (const { name, value, options } of values) {
          try { store.set(name, value, options); } catch { /* Response-bound cookies still persist. */ }
          // Keep session/verifier cookies on the exact redirect response.
          response.cookies.set(name, value, options);
        }
      },
    },
  });
  try {
    const result = code ? await supabase.auth.exchangeCodeForSession(code) : await supabase.auth.verifyOtp({ token_hash: hash!, type: type as EmailOtpType });
    if (result.error) return fail();
  } catch { return fail(); }
  // A fresh request consumes the stored session before role/account checks.
  return response;
}
