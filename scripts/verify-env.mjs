const required = [
  "NEXT_PUBLIC_SUPABASE_URL",
  "NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY",
  "NEXT_PUBLIC_TURNSTILE_SITE_KEY",
  "TURNSTILE_SECRET_KEY",
  "RESEND_API_KEY",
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

try {
  new URL(process.env.NEXT_PUBLIC_SUPABASE_URL);
} catch {
  console.error("NEXT_PUBLIC_SUPABASE_URL is not a valid URL.");
  process.exit(1);
}

console.log(`Environment check passed (${required.length} required variables present).`);
