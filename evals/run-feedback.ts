import { mkdirSync, readFileSync, writeFileSync, appendFileSync } from "node:fs";
import { join } from "node:path";
import { parseArgs } from "node:util";
import { budgetedClient } from "./lib/budget";
import { GoldenSet } from "./golden/schema";
import { assessAnswer } from "../src/lib/feedback/assess";
import { TECHNIQUES, type Technique } from "../src/lib/feedback/prompts";
import { CHAT_MODELS, type ChatModel } from "../src/lib/llm/models";

const { values } = parseArgs({
  options: {
    techniques: { type: "string", default: TECHNIQUES.join(",") },
    models: { type: "string", default: "openai/gpt-6-luna" },
    repeats: { type: "string", default: "1" },
    temperature: { type: "string", default: "0.2" },
    effort: { type: "string" },
    items: { type: "string" },
    concurrency: { type: "string", default: "6" },
    name: { type: "string", default: "run" },
  },
});

const techniques = values.techniques.split(",") as Technique[];
const models = values.models.split(",") as ChatModel[];
for (const t of techniques) if (!TECHNIQUES.includes(t)) throw new Error(`Unknown technique ${t}`);
for (const m of models) if (!CHAT_MODELS.includes(m)) throw new Error(`Model ${m} is not on the allow-list`);

const golden = GoldenSet.parse(JSON.parse(readFileSync(join(import.meta.dirname, "golden", "answers.json"), "utf8")));
const items = values.items ? golden.filter((g) => values.items!.split(",").includes(g.id)) : golden;
const temperature = Number(values.temperature);
const reasoningEffort = values.effort as "minimal" | "low" | "medium" | "high" | undefined;
const repeats = Number(values.repeats);

const runId = `${new Date().toISOString().replace(/[:.]/g, "-")}-${values.name}`;
const dir = join(import.meta.dirname, "results", "runs", runId);
mkdirSync(dir, { recursive: true });
writeFileSync(
  join(dir, "meta.json"),
  JSON.stringify({ runId, techniques, models, repeats, temperature, reasoningEffort, items: items.map((i) => i.id) }, null, 2),
);

const client = budgetedClient(`feedback-eval:${values.name}`);
const jobs = models.flatMap((model) =>
  techniques.flatMap((technique) =>
    Array.from({ length: repeats }, (_, repeat) => items.map((item) => ({ model, technique, repeat, item }))).flat(),
  ),
);

let done = 0;
async function worker() {
  while (jobs.length > 0) {
    const job = jobs.shift()!;
    const base = { itemId: job.item.id, model: job.model, technique: job.technique, repeat: job.repeat, temperature, reasoningEffort };
    try {
      const result = await assessAnswer(
        client,
        { targetRole: job.item.targetRole, questionType: job.item.questionType, question: job.item.question, answer: job.item.answer },
        { technique: job.technique, model: job.model, temperature, reasoningEffort },
      );
      appendFileSync(join(dir, "outputs.jsonl"), JSON.stringify({ ...base, ok: true, ...result }) + "\n");
    } catch (error) {
      if (String(error).includes("spend cap")) throw error;
      appendFileSync(join(dir, "outputs.jsonl"), JSON.stringify({ ...base, ok: false, error: String(error).slice(0, 300) }) + "\n");
    }
    done += 1;
    if (done % 20 === 0) console.log(`${done} done`);
  }
}
await Promise.all(Array.from({ length: Number(values.concurrency) }, worker));
console.log(`Run ${runId} finished: ${done} assessments`);
