const MAX_RESEND_RESPONSE_BYTES = 16 * 1024;

export async function readBoundedResendJson(response: Response): Promise<unknown | null> {
  const declaredLength = response.headers.get("content-length");
  if (declaredLength && /^\d+$/.test(declaredLength) && Number(declaredLength) > MAX_RESEND_RESPONSE_BYTES) {
    await response.body?.cancel().catch(() => undefined);
    return null;
  }
  if (!response.body) return null;

  const reader = response.body.getReader();
  const chunks: Uint8Array[] = [];
  let total = 0;
  try {
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      total += value.byteLength;
      if (total > MAX_RESEND_RESPONSE_BYTES) {
        await reader.cancel().catch(() => undefined);
        return null;
      }
      chunks.push(value);
    }
  } catch {
    return null;
  } finally {
    reader.releaseLock();
  }

  const bytes = new Uint8Array(total);
  let offset = 0;
  for (const chunk of chunks) { bytes.set(chunk, offset); offset += chunk.byteLength; }
  try {
    return JSON.parse(new TextDecoder("utf-8", { fatal: true }).decode(bytes)) as unknown;
  } catch {
    return null;
  }
}

export function resendMessageId(value: unknown): string | null {
  if (!value || typeof value !== "object" || Array.isArray(value)) return null;
  const id = (value as Record<string, unknown>).id;
  return typeof id === "string" && id.length > 0 && id.length <= 255 ? id : null;
}

export function resendAcceptance(value: unknown): { kind: "confirmed"; messageId: string } | { kind: "unconfirmed" } {
  const messageId = resendMessageId(value);
  return messageId ? { kind: "confirmed", messageId } : { kind: "unconfirmed" };
}

export function resendErrorMessage(value: unknown): string {
  if (!value || typeof value !== "object" || Array.isArray(value)) return "Email provider error.";
  const message = (value as Record<string, unknown>).message;
  return typeof message === "string" && message.trim().length > 0
    ? message.trim().slice(0, 500)
    : "Email provider error.";
}
