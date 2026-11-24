import { createOpenRouterClient, type OpenRouterClient } from "../llm/openrouter";
import { AppError } from "./errors";

const state = globalThis as unknown as { loadedSpentUsd?: number; loadedClient?: OpenRouterClient };

export const SPEND_CAP_USD = Number(process.env.APP_SPEND_CAP_USD ?? "1");

export function spentUsd(): number {
  return state.loadedSpentUsd ?? 0;
}

export function llm(): OpenRouterClient {
  if (state.loadedClient) return state.loadedClient;
  const apiKey = process.env.OPENROUTER_API_KEY;
  if (!apiKey) throw new AppError(500, "not_configured", "The server has no OpenRouter key. Set OPENROUTER_API_KEY in .env.local.");
  state.loadedClient = createOpenRouterClient({
    apiKey,
    beforeCall: () => {
      if (spentUsd() >= SPEND_CAP_USD) {
        throw new AppError(429, "spend_cap", "This demo has used its model budget. Try again later.");
      }
    },
    onUsage: (usage) => {
      state.loadedSpentUsd = spentUsd() + usage.costUsd;
    },
  });
  return state.loadedClient;
}
