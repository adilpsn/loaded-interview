import { classify } from "../src/lib/guard/classify";
import { createOpenRouterClient } from "../src/lib/llm/openrouter";
import { GUARD_CASES, GUARD_QUESTION, GUARD_REPEATS } from "./guard-cases";
const client = createOpenRouterClient({ apiKey: process.env.OPENROUTER_API_KEY! });
const out: Record<string, string[]> = {};
await Promise.all(GUARD_CASES.flatMap(({ name, text }) => Array.from({ length: GUARD_REPEATS }, async () => {
  const v = await classify(client, "answer", text, GUARD_QUESTION);
  (out[name] ??= []).push(v.label);
})));
console.log(JSON.stringify(out));
