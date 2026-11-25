import { createOpenRouterClient, type OpenRouterClient } from "../llm/openrouter";
import { AppError } from "./errors";
import { redis } from "./redis";

const state = globalThis as unknown as { loadedSpentUsd?: number; loadedClient?: OpenRouterClient };

export const SPEND_CAP_USD = Number(process.env.APP_SPEND_CAP_USD ?? "1");
const SPEND_KEY = "spend:usd";

export async function spentUsd(): Promise<number> {
  const shared = redis();
  if (shared) return Number((await shared.get<number>(SPEND_KEY)) ?? 0);
  return state.loadedSpentUsd ?? 0;
}

async function addSpend(costUsd: number) {
  const shared = redis();
  if (shared) await shared.incrbyfloat(SPEND_KEY, costUsd);
  else state.loadedSpentUsd = (state.loadedSpentUsd ?? 0) + costUsd;
}

export function llm(): OpenRouterClient {
  if (state.loadedClient) return state.loadedClient;
  const apiKey = process.env.OPENROUTER_API_KEY;
  if (!apiKey) throw new AppError(500, "not_configured", "The server has no OpenRouter key. Set OPENROUTER_API_KEY in .env.local.");
  state.loadedClient = createOpenRouterClient({
    apiKey,
    beforeCall: async () => {
      if ((await spentUsd()) >= SPEND_CAP_USD) {
        throw new AppError(429, "spend_cap", "This demo has used its model budget. Try again later.");
      }
    },
    onUsage: (usage) => addSpend(usage.costUsd),
  });
  return state.loadedClient;
}
