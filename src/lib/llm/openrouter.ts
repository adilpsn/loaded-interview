import type { ChatModel } from "./models";

export type Role = "system" | "user" | "assistant";

export interface Message {
  role: Role;
  content: string;
}

export type ResponseFormat =
  | { type: "text" }
  | { type: "json_object" }
  | {
      type: "json_schema";
      json_schema: { name: string; strict: boolean; schema: Record<string, unknown> };
    };

export interface ChatRequest {
  model: ChatModel;
  messages: Message[];
  temperature?: number;
  maxTokens?: number;
  responseFormat?: ResponseFormat;
  reasoningEffort?: "minimal" | "low" | "medium" | "high";
  seed?: number;
}

export interface Usage {
  promptTokens: number;
  completionTokens: number;
  costUsd: number;
}

export interface ChatResult {
  content: string;
  usage: Usage;
  latencyMs: number;
  model: string;
  finishReason: string | null;
}

interface ApiError {
  error?: { message?: string };
}

interface ChatResponse extends ApiError {
  model: string;
  usage?: { prompt_tokens?: number; completion_tokens?: number; cost?: number };
  choices?: Array<{ message?: { content?: string }; finish_reason?: string }>;
}

interface EmbeddingResponse extends ApiError {
  usage?: { cost?: number };
  data: Array<{ embedding: number[] }>;
}

export class OpenRouterError extends Error {
  constructor(
    message: string,
    readonly status: number,
    readonly body: unknown,
  ) {
    super(message);
  }
}

export interface ClientOptions {
  apiKey: string;
  baseUrl?: string;
  beforeCall?: () => void | Promise<void>;
  onUsage?: (usage: Usage, request: ChatRequest) => void | Promise<void>;
}

export function createOpenRouterClient(options: ClientOptions) {
  const baseUrl = options.baseUrl ?? "https://openrouter.ai/api/v1";
  const headers = {
    Authorization: `Bearer ${options.apiKey}`,
    "Content-Type": "application/json",
    "X-Title": "Rehearse",
  };

  async function chat(request: ChatRequest): Promise<ChatResult> {
    await options.beforeCall?.();
    const body = {
      model: request.model,
      messages: request.messages,
      temperature: request.temperature,
      max_tokens: request.maxTokens,
      response_format: request.responseFormat,
      reasoning: request.reasoningEffort ? { effort: request.reasoningEffort } : undefined,
      seed: request.seed,
      usage: { include: true },
    };
    const started = performance.now();
    const response = await fetch(`${baseUrl}/chat/completions`, {
      method: "POST",
      headers,
      body: JSON.stringify(body),
    });
    const json = (await response.json()) as ChatResponse;
    const latencyMs = performance.now() - started;
    if (!response.ok || json.error) {
      throw new OpenRouterError(
        json.error?.message ?? `OpenRouter request failed with ${response.status}`,
        response.status,
        json,
      );
    }
    const usage: Usage = {
      promptTokens: json.usage?.prompt_tokens ?? 0,
      completionTokens: json.usage?.completion_tokens ?? 0,
      costUsd: json.usage?.cost ?? 0,
    };
    await options.onUsage?.(usage, request);
    const choice = json.choices?.[0];
    return {
      content: choice?.message?.content ?? "",
      usage,
      latencyMs,
      model: json.model,
      finishReason: choice?.finish_reason ?? null,
    };
  }

  async function embed(model: string, input: string[]): Promise<{ vectors: number[][]; costUsd: number }> {
    await options.beforeCall?.();
    const response = await fetch(`${baseUrl}/embeddings`, {
      method: "POST",
      headers,
      body: JSON.stringify({ model, input }),
    });
    const json = (await response.json()) as EmbeddingResponse;
    if (!response.ok || json.error) {
      throw new OpenRouterError(json.error?.message ?? "Embedding request failed", response.status, json);
    }
    const costUsd = json.usage?.cost ?? 0;
    return { vectors: json.data.map((d) => d.embedding), costUsd };
  }

  return { chat, embed };
}

export type OpenRouterClient = ReturnType<typeof createOpenRouterClient>;
