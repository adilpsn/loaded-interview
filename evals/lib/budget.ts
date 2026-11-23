import { appendFileSync, existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { createOpenRouterClient } from "../../src/lib/llm/openrouter";

const LEDGER = join(import.meta.dirname, "..", "results", "ledger.jsonl");

export function spentUsd(): number {
  if (!existsSync(LEDGER)) return 0;
  return readFileSync(LEDGER, "utf8")
    .split("\n")
    .filter(Boolean)
    .reduce((sum, line) => sum + (JSON.parse(line).costUsd as number), 0);
}

export function budgetedClient(label: string) {
  const apiKey = process.env.OPENROUTER_API_KEY;
  if (!apiKey) throw new Error("OPENROUTER_API_KEY is not set");
  const cap = Number(process.env.EVAL_SPEND_CAP_USD ?? "2.5");
  return createOpenRouterClient({
    apiKey,
    beforeCall: () => {
      const spent = spentUsd();
      if (spent >= cap) throw new Error(`Eval spend cap reached: $${spent.toFixed(4)} of $${cap}`);
    },
    onUsage: (usage, request) => {
      appendFileSync(
        LEDGER,
        JSON.stringify({ at: new Date().toISOString(), label, model: request.model, ...usage }) + "\n",
      );
    },
  });
}
