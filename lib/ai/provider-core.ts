export type AiRole = "system" | "user" | "assistant";
export type AiMessage = { role: AiRole; content: string };
export type AiCompletion = {
  content: string;
  model: string;
  usage: { inputTokens: number; outputTokens: number } | null;
};

export type AiProviderFailureCode = "unavailable" | "timeout" | "rejected" | "invalid_request" | "invalid_response";

export class AiProviderError extends Error {
  readonly code: AiProviderFailureCode;
  constructor(code: AiProviderFailureCode) {
    super(code === "timeout" ? "AI provider timed out." : code === "rejected" ? "AI provider rejected the request." : code === "invalid_request" ? "AI request is invalid." : code === "invalid_response" ? "AI provider returned an invalid response." : "AI provider is unavailable.");
    this.name = "AiProviderError";
    this.code = code;
  }
}

export interface AiProvider {
  complete(messages: AiMessage[], options?: { maxOutputTokens?: number; timeoutMs?: number }): Promise<AiCompletion>;
}

export async function readBoundedJson(response: Response): Promise<unknown> {
  const maxBytes = 200_000;
  const declaredLength = response.headers.get("content-length");
  if (declaredLength && /^\d+$/.test(declaredLength) && Number(declaredLength) > maxBytes) throw new AiProviderError("invalid_response");
  if (!response.body) throw new AiProviderError("invalid_response");
  const reader = response.body.getReader();
  const chunks: Uint8Array[] = [];
  let total = 0;
  try {
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      total += value.byteLength;
      if (total > maxBytes) {
        await reader.cancel().catch(() => undefined);
        throw new AiProviderError("invalid_response");
      }
      chunks.push(value);
    }
  } finally {
    reader.releaseLock();
  }
  const bytes = new Uint8Array(total);
  let offset = 0;
  for (const chunk of chunks) { bytes.set(chunk, offset); offset += chunk.byteLength; }
  try { return JSON.parse(new TextDecoder().decode(bytes)) as unknown; }
  catch { throw new AiProviderError("invalid_response"); }
}

export function validMessages(messages: unknown): messages is AiMessage[] {
  if (!Array.isArray(messages) || messages.length < 1 || messages.length > 20) return false;
  let total = 0;
  for (const message of messages) {
    if (!message || typeof message !== "object" || !["system", "user", "assistant"].includes(message.role) || typeof message.content !== "string") return false;
    const length = message.content.trim().length;
    if (length < 1 || length > 10_000) return false;
    total += length;
    if (total > 30_000) return false;
  }
  return true;
}

export function tokenCount(value: unknown) {
  return Number.isSafeInteger(value) && Number(value) >= 0 ? Number(value) : null;
}

export function providerCredentialReady(value: unknown): value is string {
  return typeof value === "string" && value.trim().length > 0;
}
