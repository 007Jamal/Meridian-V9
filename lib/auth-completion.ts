import { NextResponse } from "next/server";
import { requireAdminAccess } from "@/lib/admin-core";
import { isActiveProfile } from "@/lib/access-policy";
import { authNextCookieName, authRequestOrigin, postLoginPath, safeRedirectPath } from "@/lib/auth-navigation";

export function authRequestUrl(request: Request) {
  const url = new URL(request.url);
  const origin = authRequestOrigin(request.url, request.headers.get("host"), process.env.APP_ORIGIN);
  return new URL(`${url.pathname}${url.search}`, origin);
}

export async function completeAuthentication(requestUrl: URL) {
  const finish = (response: NextResponse) => {
    response.cookies.set(authNextCookieName, "", { path: "/", maxAge: 0, sameSite: "lax", secure: requestUrl.protocol === "https:" });
    return response;
  };
  const { supabase, user, profile, allowed } = await requireAdminAccess();
  const next = safeRedirectPath(requestUrl.searchParams.get("next"));
  if (!user) {
    const login = new URL("/login", requestUrl.origin);
    if (next) login.searchParams.set("next", next);
    return finish(NextResponse.redirect(login));
  }
  if (!isActiveProfile(profile)) {
    await supabase.auth.signOut({ scope: "local" });
    return finish(NextResponse.redirect(new URL("/login?error=account_unavailable", requestUrl.origin)));
  }
  return finish(NextResponse.redirect(new URL(postLoginPath(next, allowed), requestUrl.origin)));
}
