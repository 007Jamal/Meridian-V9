const emailPattern = /^[^\s@<>]+@[^\s@<>]+\.[^\s@<>]+$/;

export function preparePublicConsultation(input: { name: string; email: string }) {
  const name = input.name.trim();
  const email = input.email.trim().toLowerCase();
  if (name.length < 2 || name.length > 120) return { ok: false as const, error: "Enter your name using 2–120 characters." };
  if (email.length > 254 || !emailPattern.test(email)) return { ok: false as const, error: "Enter a valid email address." };
  return { ok: true as const, draft: { name, email } };
}
