import { Redis } from "@upstash/redis";

const state = globalThis as unknown as { loadedRedis?: Redis | null };

export function redis(): Redis | null {
  if (state.loadedRedis !== undefined) return state.loadedRedis;
  const url = process.env.KV_REST_API_URL ?? process.env.UPSTASH_REDIS_REST_URL;
  const token = process.env.KV_REST_API_TOKEN ?? process.env.UPSTASH_REDIS_REST_TOKEN;
  state.loadedRedis = url && token ? new Redis({ url, token }) : null;
  return state.loadedRedis;
}
