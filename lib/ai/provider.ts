import "server-only";

export type AiRole = "system" | "user" | "assistant";
export type AiMessage = { role: AiRole; content: string };
export type AiCompletion = {
  content: string;
  model: string;
  usage: { inputTokens: number; outputTokens: number } | null;
};

export type AiProviderFailureCode = "unavailable" | "timeout" | "rejected" | "invalid_request" | "invalid_response";

export class AiProviderError extends Error {
  constructor(readonly code: AiProviderFailureCode) {
    super(code === "timeout" ? "AI provider timed out." : code === "rejected" ? "AI provider rejected the request." : code === "invalid_request" ? "AI request is invalid." : code === "invalid_response" ? "AI provider returned an invalid response." : "AI provider is unavailable.");
    this.name = "AiProviderError";
  }
}

export interface AiProvider {
  complete(messages: AiMessage[], options?: { maxOutputTokens?: number; timeoutMs?: number }): Promise<AiCompletion>;
}

type DeepSeekResponse = {
  choices?: Array<{ message?: { role?: unknown; content?: unknown } }>;
  model?: unknown;
  usage?: { prompt_tokens?: unknown; completion_tokens?: unknown };
};

async function readBoundedJson(response: Response): Promise<unknown> {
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

function validMessages(messages: AiMessage[]) {
  if (!Array.isArray(messages) || messages.length < 1 || messages.length > 20) return false;
  let total = 0;
  for (const message of messages) {
    if (!message || !["system", "user", "assistant"].includes(message.role) || typeof message.content !== "string") return false;
    const length = message.content.trim().length;
    if (length < 1 || length > 10_000) return false;
    total += length;
    if (total > 30_000) return false;
  }
  return true;
}

function tokenCount(value: unknown) {
  return Number.isSafeInteger(value) && Number(value) >= 0 ? Number(value) : null;
}

export class DeepSeekProvider implements AiProvider {
  async complete(messages: AiMessage[], options: { maxOutputTokens?: number; timeoutMs?: number } = {}): Promise<AiCompletion> {
    if (!validMessages(messages)) throw new AiProviderError("invalid_request");
    const maxOutputTokens = options.maxOutputTokens ?? 1200;
    const timeoutMs = options.timeoutMs ?? 15_000;
    if (!Number.isInteger(maxOutputTokens) || maxOutputTokens < 1 || maxOutputTokens > 4096 || !Number.isInteger(timeoutMs) || timeoutMs < 1000 || timeoutMs > 30_000) throw new AiProviderError("invalid_request");

    const apiKey = process.env.DEEPSEEK_API_KEY;
    if (!apiKey) throw new AiProviderError("unavailable");
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), timeoutMs);
    try {
      const response = await fetch("https://api.deepseek.com/chat/completions", {
        method: "POST",
        headers: { Authorization: `Bearer ${apiKey}`, "Content-Type": "application/json" },
        body: JSON.stringify({ model: "deepseek-chat", messages, max_tokens: maxOutputTokens, stream: false }),
        signal: controller.signal,
        cache: "no-store",
      });
      if (!response.ok) throw new AiProviderError(response.status === 401 || response.status === 403 || response.status === 429 ? "rejected" : "unavailable");
      const parsed = await readBoundedJson(response);
      if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) throw new AiProviderError("invalid_response");
      const data = parsed as DeepSeekResponse;
      const content = data.choices?.[0]?.message?.content;
      if (typeof content !== "string" || !content.trim() || content.length > 20_000) throw new AiProviderError("invalid_response");
      const inputTokens = tokenCount(data.usage?.prompt_tokens), outputTokens = tokenCount(data.usage?.completion_tokens);
      return { content, model: typeof data.model === "string" && data.model.length <= 120 ? data.model : "deepseek-chat", usage: inputTokens === null || outputTokens === null ? null : { inputTokens, outputTokens } };
    } catch (error) {
      if (error instanceof AiProviderError) throw error;
      if (controller.signal.aborted) throw new AiProviderError("timeout");
      throw new AiProviderError("unavailable");
    } finally {
      clearTimeout(timer);
    }
  }
}
