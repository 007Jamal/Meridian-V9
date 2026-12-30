export function prepareGrantRevocation(reason: unknown, eligible: boolean) {
  if (!eligible) return { ok: false as const, error: "This recorded grant is not eligible for revocation preparation." };
  if (typeof reason !== "string") return { ok: false as const, error: "Enter a reason for the proposed revocation." };
  const normalized = reason.trim();
  if (normalized.length < 20 || normalized.length > 1000) return { ok: false as const, error: "Use 20–1,000 characters to explain the proposed revocation." };
  return { ok: true as const, draft: { reason: normalized } };
}
