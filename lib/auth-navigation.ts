export function safeRedirectPath(value: string | null | undefined): string | null {
  if (!value || !value.startsWith("/") || value.startsWith("//")) return null;
  if (/[\u0000-\u0020\u007f\\]/.test(value) || /%(?:0[0-9a-f]|1[0-9a-f]|7f|5c|2f)/i.test(value)) return null;
  try {
    const base = "https://navigation.invalid";
    const target = new URL(value, base);
    if (target.origin !== base) return null;
    return `${target.pathname}${target.search}${target.hash}`;
  } catch {
    return null;
  }
}

export const authNextCookieName = "meridian_auth_next";

export function savedAuthNext(value: string | null | undefined): string | null {
  if (!value || value.length > 2048) return null;
  if (value.startsWith("/")) return safeRedirectPath(value);
  try { return safeRedirectPath(decodeURIComponent(value)); } catch { return null; }
}

export function authNextCookie(value: string | null | undefined, secure: boolean) {
  const next = safeRedirectPath(value);
  return `${authNextCookieName}=${next ? encodeURIComponent(next) : ""}; Path=/; Max-Age=${next ? 600 : 0}; SameSite=Lax${secure ? "; Secure" : ""}`;
}

export function postLoginPath(requested: string | null | undefined, adminAccess: boolean) {
  const path = safeRedirectPath(requested);
  if (path && !adminAccess) {
    try {
      const pathname = decodeURIComponent(new URL(path, "https://navigation.invalid").pathname);
      if (/^\/admin(?:\/|$)/.test(pathname)) return "/portal";
    } catch { return "/portal"; }
  }
  return path ?? (adminAccess ? "/admin" : "/portal");
}

export function authRequestOrigin(requestUrl: string, host: string | null, configuredOrigin?: string) {
  const request = new URL(requestUrl);
  const loopback = new Set(["localhost", "127.0.0.1", "[::1]"]);
  if (configuredOrigin) {
    const configured = new URL(configuredOrigin);
    if (configured.username || configured.password || (configured.protocol !== "https:" && !(configured.protocol === "http:" && loopback.has(configured.hostname)))) throw new Error("Invalid APP_ORIGIN configuration.");
    return configured.origin;
  }
  // Next can normalize a loopback request URL to localhost. Preserve the actual
  // loopback host so callback cookies stay on the browser's original hostname.
  // Arbitrary forwarded-host headers never supply a redirect destination.
  if (loopback.has(request.hostname) && host) {
    try {
      const candidate = new URL(`${request.protocol}//${host}`);
      if (!candidate.username && !candidate.password && loopback.has(candidate.hostname) && candidate.host.toLowerCase() === host.toLowerCase()) return candidate.origin;
    } catch { /* Fall back to the framework-provided origin. */ }
  }
  return request.origin;
}
