/**
 * AI Provider Registry.
 * Manages multiple AI providers (OpenAI, Anthropic, DeepSeek, etc.)
 * and routes requests to the appropriate one based on capabilities.
 */

import type { AIProvider, ProviderCapability, ProviderKind } from "@stellar/core";

/* ── Provider Configuration ──────────────────────────── */

export interface ProviderConfig {
  readonly baseUrl: string;
  readonly apiKey: string;
  readonly model: string;
  readonly extraHeaders?: Record<string, string>;
}

/** Default base URLs for known providers */
export const PROVIDER_DEFAULTS: Record<ProviderKind, { baseUrl: string; model: string }> = {
  openai: { baseUrl: "https://api.openai.com/v1", model: "gpt-4o" },
  anthropic: { baseUrl: "https://api.anthropic.com/v1", model: "claude-sonnet-4-20250514" },
  deepseek: { baseUrl: "https://api.deepseek.com/v1", model: "deepseek-chat" },
  gemini: { baseUrl: "https://generativelanguage.googleapis.com/v1beta", model: "gemini-2.0-flash" },
  xai: { baseUrl: "https://api.x.ai/v1", model: "grok-3" },
  ollama: { baseUrl: "http://localhost:11434/api", model: "llama3.2" },
  openai_compatible: { baseUrl: "", model: "" },
};

/* ── Chat Completion Types ───────────────────────────── */

export interface ChatCompletionMessage {
  readonly role: "system" | "user" | "assistant";
  readonly content: string;
}

export interface ChatCompletionRequest {
  readonly messages: readonly ChatCompletionMessage[];
  readonly maxTokens?: number;
  readonly temperature?: number;
  readonly stream?: boolean;
}

export interface ChatCompletionResponse {
  readonly content: string;
  readonly finishReason: "stop" | "length" | "error";
  readonly usage?: {
    readonly promptTokens: number;
    readonly completionTokens: number;
  };
}

/** Streaming chunk emitted during SSE streaming */
export interface StreamChunk {
  readonly delta: string;
  readonly done: boolean;
}

/* ── Provider Interface ──────────────────────────────── */

export interface ProviderRuntime {
  /** Send a chat completion request and get a full response */
  chat(request: ChatCompletionRequest): Promise<ChatCompletionResponse>;

  /** Stream a chat completion, yielding chunks as they arrive */
  chatStream(request: ChatCompletionRequest): AsyncGenerator<StreamChunk>;

  /** Generate embeddings for a list of texts */
  embed?(texts: readonly string[]): Promise<readonly number[][]>;
}

/* ── OpenAI-Compatible Runtime ───────────────────────── */

/**
 * Creates a runtime for OpenAI-compatible APIs.
 * Works with: OpenAI, DeepSeek, xAI, Ollama (in compat mode), and any other provider
 * that implements the OpenAI chat completions API.
 */
export function createOpenAICompatibleRuntime(config: ProviderConfig): ProviderRuntime {
  const headers: Record<string, string> = {
    "Content-Type": "application/json",
    ...(config.apiKey ? { Authorization: `Bearer ${config.apiKey}` } : {}),
    ...(config.extraHeaders ?? {}),
  };

  return {
    async chat(request) {
      const body = {
        model: config.model,
        messages: request.messages.map((m) => ({ role: m.role, content: m.content })),
        max_tokens: request.maxTokens ?? 4096,
        temperature: request.temperature ?? 0.7,
        stream: false,
      };

      const res = await fetch(`${config.baseUrl}/chat/completions`, {
        method: "POST",
        headers,
        body: JSON.stringify(body),
      });

      if (!res.ok) {
        const text = await res.text();
        throw new Error(`Provider error ${res.status}: ${text}`);
      }

      const data = await res.json() as {
        choices: Array<{ message: { content: string }; finish_reason: string }>;
        usage?: { prompt_tokens: number; completion_tokens: number };
      };

      const choice = data.choices[0];
      return {
        content: choice?.message.content ?? "",
        finishReason: (choice?.finish_reason as "stop" | "length") ?? "stop",
        usage: data.usage
          ? { promptTokens: data.usage.prompt_tokens, completionTokens: data.usage.completion_tokens }
          : undefined,
      };
    },

    async *chatStream(request) {
      const body = {
        model: config.model,
        messages: request.messages.map((m) => ({ role: m.role, content: m.content })),
        max_tokens: request.maxTokens ?? 4096,
        temperature: request.temperature ?? 0.7,
        stream: true,
      };

      const res = await fetch(`${config.baseUrl}/chat/completions`, {
        method: "POST",
        headers,
        body: JSON.stringify(body),
      });

      if (!res.ok) {
        const text = await res.text();
        throw new Error(`Provider error ${res.status}: ${text}`);
      }

      const reader = res.body?.getReader();
      if (!reader) throw new Error("No response body for streaming");

      const decoder = new TextDecoder();
      let buffer = "";

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;

        buffer += decoder.decode(value, { stream: true });
        const lines = buffer.split("\n");
        buffer = lines.pop() ?? "";

        for (const line of lines) {
          const trimmed = line.trim();
          if (!trimmed.startsWith("data: ")) continue;
          const payload = trimmed.slice(6);
          if (payload === "[DONE]") {
            yield { delta: "", done: true };
            return;
          }

          try {
            const parsed = JSON.parse(payload) as {
              choices: Array<{ delta: { content?: string }; finish_reason?: string }>;
            };
            const delta = parsed.choices[0]?.delta.content ?? "";
            const finished = parsed.choices[0]?.finish_reason === "stop";
            if (delta || finished) {
              yield { delta, done: finished };
            }
          } catch {
            /* Skip malformed SSE lines */
          }
        }
      }
    },

    async embed(texts) {
      const body = { model: config.model, input: texts };
      const res = await fetch(`${config.baseUrl}/embeddings`, {
        method: "POST",
        headers,
        body: JSON.stringify(body),
      });

      if (!res.ok) {
        const text = await res.text();
        throw new Error(`Embedding error ${res.status}: ${text}`);
      }

      const data = await res.json() as {
        data: Array<{ embedding: number[] }>;
      };

      return data.data.map((d) => d.embedding);
    },
  };
}

/* ── Anthropic Runtime ───────────────────────────────── */

/**
 * Runtime for the Anthropic Messages API.
 * Anthropic uses a different API shape than OpenAI.
 */
export function createAnthropicRuntime(config: ProviderConfig): ProviderRuntime {
  const headers: Record<string, string> = {
    "Content-Type": "application/json",
    "x-api-key": config.apiKey,
    "anthropic-version": "2023-06-01",
    ...(config.extraHeaders ?? {}),
  };

  return {
    async chat(request) {
      const systemMsg = request.messages.find((m) => m.role === "system");
      const nonSystemMsgs = request.messages.filter((m) => m.role !== "system");

      const body: Record<string, unknown> = {
        model: config.model,
        max_tokens: request.maxTokens ?? 4096,
        messages: nonSystemMsgs.map((m) => ({ role: m.role, content: m.content })),
      };
      if (systemMsg) {
        body.system = systemMsg.content;
      }

      const res = await fetch(`${config.baseUrl}/messages`, {
        method: "POST",
        headers,
        body: JSON.stringify(body),
      });

      if (!res.ok) {
        const text = await res.text();
        throw new Error(`Anthropic error ${res.status}: ${text}`);
      }

      const data = await res.json() as {
        content: Array<{ type: string; text: string }>;
        stop_reason: string;
        usage: { input_tokens: number; output_tokens: number };
      };

      const text = data.content
        .filter((c) => c.type === "text")
        .map((c) => c.text)
        .join("");

      return {
        content: text,
        finishReason: data.stop_reason === "end_turn" ? "stop" : "length",
        usage: {
          promptTokens: data.usage.input_tokens,
          completionTokens: data.usage.output_tokens,
        },
      };
    },

    async *chatStream(request) {
      const systemMsg = request.messages.find((m) => m.role === "system");
      const nonSystemMsgs = request.messages.filter((m) => m.role !== "system");

      const body: Record<string, unknown> = {
        model: config.model,
        max_tokens: request.maxTokens ?? 4096,
        messages: nonSystemMsgs.map((m) => ({ role: m.role, content: m.content })),
        stream: true,
      };
      if (systemMsg) {
        body.system = systemMsg.content;
      }

      const res = await fetch(`${config.baseUrl}/messages`, {
        method: "POST",
        headers,
        body: JSON.stringify(body),
      });

      if (!res.ok) {
        const text = await res.text();
        throw new Error(`Anthropic stream error ${res.status}: ${text}`);
      }

      const reader = res.body?.getReader();
      if (!reader) throw new Error("No response body");

      const decoder = new TextDecoder();
      let buffer = "";

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;

        buffer += decoder.decode(value, { stream: true });
        const lines = buffer.split("\n");
        buffer = lines.pop() ?? "";

        for (const line of lines) {
          const trimmed = line.trim();
          if (!trimmed.startsWith("data: ")) continue;

          try {
            const event = JSON.parse(trimmed.slice(6)) as {
              type: string;
              delta?: { type: string; text?: string };
            };

            if (event.type === "content_block_delta" && event.delta?.text) {
              yield { delta: event.delta.text, done: false };
            } else if (event.type === "message_stop") {
              yield { delta: "", done: true };
              return;
            }
          } catch {
            /* Skip malformed lines */
          }
        }
      }
    },
  };
}

/* ── Gemini Runtime ──────────────────────────────────── */

export function createGeminiRuntime(config: ProviderConfig): ProviderRuntime {
  return {
    async chat(request) {
      const contents = request.messages
        .filter((m) => m.role !== "system")
        .map((m) => ({
          role: m.role === "assistant" ? "model" : "user",
          parts: [{ text: m.content }],
        }));

      const systemInstruction = request.messages.find((m) => m.role === "system");

      const body: Record<string, unknown> = {
        contents,
        generationConfig: {
          maxOutputTokens: request.maxTokens ?? 4096,
          temperature: request.temperature ?? 0.7,
        },
      };
      if (systemInstruction) {
        body.systemInstruction = { parts: [{ text: systemInstruction.content }] };
      }

      const url = `${config.baseUrl}/models/${config.model}:generateContent?key=${config.apiKey}`;
      const res = await fetch(url, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });

      if (!res.ok) {
        const text = await res.text();
        throw new Error(`Gemini error ${res.status}: ${text}`);
      }

      const data = await res.json() as {
        candidates: Array<{ content: { parts: Array<{ text: string }> } }>;
      };

      const text = data.candidates[0]?.content.parts.map((p) => p.text).join("") ?? "";
      return { content: text, finishReason: "stop" };
    },

    async *chatStream(_request) {
      /* Gemini streaming uses a different protocol — simplified fallback */
      const response = await this.chat(_request);
      yield { delta: response.content, done: true };
    },
  };
}

/* ── Runtime Factory ─────────────────────────────────── */

/**
 * Create the appropriate runtime for a given provider.
 * @param provider - The AI provider configuration
 * @param apiKey - The API key (stored separately for security)
 */
export function createRuntime(
  provider: AIProvider,
  apiKey: string
): ProviderRuntime {
  const config: ProviderConfig = {
    baseUrl: provider.baseUrl || PROVIDER_DEFAULTS[provider.kind].baseUrl,
    apiKey,
    model: provider.model || PROVIDER_DEFAULTS[provider.kind].model,
  };

  switch (provider.kind) {
    case "anthropic":
      return createAnthropicRuntime(config);
    case "gemini":
      return createGeminiRuntime(config);
    case "openai":
    case "deepseek":
    case "xai":
    case "ollama":
    case "openai_compatible":
      return createOpenAICompatibleRuntime(config);
  }
}

/**
 * Find the best provider for a given capability.
 * Returns the first enabled provider that supports the requested capability.
 */
export function findProvider(
  providers: readonly AIProvider[],
  capability: ProviderCapability
): AIProvider | undefined {
  return providers.find(
    (p) => p.enabled && p.capabilities.includes(capability)
  );
}
