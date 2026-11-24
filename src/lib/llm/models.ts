export const CHAT_MODELS = [
  "openai/gpt-6-luna",
  "anthropic/claude-sonnet-5.5",
  "openai/gpt-6.1-sol",
] as const;

export type ChatModel = (typeof CHAT_MODELS)[number];

export const EMBEDDING_MODELS = [
  "qwen/qwen3-embedding-8b",
  "openai/text-embedding-3-small",
  "openai/text-embedding-3-large",
] as const;

export type EmbeddingModel = (typeof EMBEDDING_MODELS)[number];

export const APP_MODEL: ChatModel = "openai/gpt-6-luna";
