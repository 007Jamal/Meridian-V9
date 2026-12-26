/**
 * Open-redirect-safe sanitizer for the post-authentication `next` parameter.
 *
 * Shared by the login page (client) and the auth callback (server) so both agree on
 * what counts as a safe internal path. Only same-origin absolute paths are allowed.
 */

const FALLBACK = "/portal";

export function safeNextPath(value: string | null | undefined, fallback: string = FALLBACK): string {
  if (!value) return fallback;

  // Must be an absolute path on the current origin.
  if (!value.startsWith("/")) return fallback;
  // Protocol-relative ("//evil.com") and backslash tricks ("/\evil.com").
  if (value.startsWith("//") || value.includes("\\")) return fallback;
  // Control characters / header injection.
  if (/[\u0000-\u001f\u007f]/.test(value)) return fallback;

  try {
    const url = new URL(value, "https://internal.invalid");
    if (url.origin !== "https://internal.invalid") return fallback;
    return `${url.pathname}${url.search}${url.hash}`;
  } catch {
    return fallback;
  }
}
