/**
 * Single source of truth for Supabase environment resolution.
 *
 * Newer Supabase projects expose a publishable key; legacy projects only expose the
 * anon key. Every Supabase client in the app must resolve them the same way — a
 * divergence here (e.g. proxy using only the publishable key) breaks the SSR session
 * handoff on any project configured with the anon key.
 */

export function getSupabaseUrl(): string {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  if (!url) throw new Error("NEXT_PUBLIC_SUPABASE_URL is not configured.");
  return url;
}

export function getSupabasePublicKey(): string {
  const key =
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY ??
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if (!key) {
    throw new Error(
      "Supabase public key is not configured. Set NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY or NEXT_PUBLIC_SUPABASE_ANON_KEY.",
    );
  }
  return key;
}

export function getSupabasePublicEnv(): { url: string; key: string } {
  return { url: getSupabaseUrl(), key: getSupabasePublicKey() };
}
