import nextEnv from "@next/env";

const { loadEnvConfig } = nextEnv;

// Load .env / .env.local the same way Next.js does, so this check works locally
// (npm run check:env) as well as in CI where variables are already injected.
loadEnvConfig(process.cwd());

const required = [
  "NEXT_PUBLIC_SUPABASE_URL",
  "NEXT_PUBLIC_TURNSTILE_SITE_KEY",
  "TURNSTILE_SECRET_KEY",
  "RESEND_API_KEY",
  "RESEND_FROM_EMAIL",
  "CONTACT_FROM_EMAIL",
  "CONTACT_INBOX_EMAIL",
  "SUPABASE_SERVICE_ROLE_KEY",
  "DEEPSEEK_API_KEY",
  "NOTIFICATION_DISPATCH_SECRET",
];

const missing = required.filter((name) => !process.env[name]?.trim());
if (missing.length) {
  console.error("Missing production environment variables:");
  for (const name of missing) console.error(`- ${name}`);
  process.exit(1);
}

// Accept either the modern publishable key or the legacy anon key — everything in the
// app resolves them the same way (lib/supabase/env.ts).
if (
  !process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY?.trim() &&
  !process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY?.trim()
) {
  console.error("Missing production environment variables:");
  console.error("- NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY (or NEXT_PUBLIC_SUPABASE_ANON_KEY)");
  process.exit(1);
}

try {
  new URL(process.env.NEXT_PUBLIC_SUPABASE_URL);
} catch {
  console.error("NEXT_PUBLIC_SUPABASE_URL is not a valid URL.");
  process.exit(1);
}

console.log(`Environment check passed (${required.length} required variables + Supabase public key).`);
