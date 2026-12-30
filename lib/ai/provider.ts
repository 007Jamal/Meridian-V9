import "server-only";
import { AiProviderError, providerCredentialReady, readBoundedJson, tokenCount, validMessages, type AiCompletion, type AiMessage, type AiProvider } from "./provider-core";
export { AiProviderError } from "./provider-core";
export type { AiCompletion, AiMessage, AiProvider, AiProviderFailureCode, AiRole } from "./provider-core";

type DeepSeekResponse = {
  choices?: Array<{ message?: { role?: unknown; content?: unknown } }>;
  model?: unknown;
  usage?: { prompt_tokens?: unknown; completion_tokens?: unknown };
};

export class DeepSeekProvider implements AiProvider {
  async complete(messages: AiMessage[], options: { maxOutputTokens?: number; timeoutMs?: number } = {}): Promise<AiCompletion> {
    if (!validMessages(messages)) throw new AiProviderError("invalid_request");
    const maxOutputTokens = options.maxOutputTokens ?? 1200;
    const timeoutMs = options.timeoutMs ?? 15_000;
    if (!Number.isInteger(maxOutputTokens) || maxOutputTokens < 1 || maxOutputTokens > 4096 || !Number.isInteger(timeoutMs) || timeoutMs < 1000 || timeoutMs > 30_000) throw new AiProviderError("invalid_request");

    const apiKey = process.env.DEEPSEEK_API_KEY?.trim();
    if (!providerCredentialReady(apiKey)) throw new AiProviderError("unavailable");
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
