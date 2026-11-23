import { appendFileSync, existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { A2uiGenerator, CatalogConfig, DirectJsonFormatFactory, ExpressFormatFactory } from "@a2ui/agent";
import { budgetedClient } from "../../evals/lib/budget";
import { agentBasicCatalog, agentCustomCatalog, type CatalogKind } from "../../src/lib/a2ui/catalogs";
import type { ChatModel } from "../../src/lib/llm/models";
import type { FormatKind, Sample } from "../../src/lib/a2ui/sample";
import { INPUTS } from "./inputs";
import { systemPrompt } from "./prompts";
import { analyse } from "./structure";

const LABEL = "a2ui-spike";
const BUDGET_USD = 0.4;
const LEDGER = join(import.meta.dirname, "..", "..", "evals", "results", "ledger.jsonl");
const EM_DASH = new RegExp(String.fromCharCode(0x2014), "g");

export function spikeSpend() {
  if (!existsSync(LEDGER)) return 0;
  return readFileSync(LEDGER, "utf8")
    .split("\n")
    .filter(Boolean)
    .map((line) => JSON.parse(line) as { label: string; costUsd: number })
    .filter((entry) => entry.label === LABEL)
    .reduce((sum, entry) => sum + entry.costUsd, 0);
}

function arg(name: string, fallback: string) {
  const found = process.argv.find((value) => value.startsWith(`--${name}=`));
  return found ? found.slice(name.length + 3) : fallback;
}

const run = arg("run", "luna-basic");
const model = arg("model", "openai/gpt-6-luna") as ChatModel;
const catalogKind = arg("catalog", "basic") as CatalogKind;
const formats = arg("formats", "express,json").split(",") as FormatKind[];
const inputIds = arg("inputs", "").split(",").filter(Boolean);
const concurrency = Number(arg("concurrency", "2"));
const idRule = arg("id-rule", "off") === "on";
const ID_RULE = "Component ids must contain only letters, digits and underscores, never hyphens.";

const catalog = catalogKind === "basic" ? agentBasicCatalog : agentCustomCatalog;
const generator = new A2uiGenerator([new CatalogConfig(catalog)]);
const processors = {
  express: generator.createProcessor({ supportedCatalogIds: [catalog.id] }, new ExpressFormatFactory()),
  json: generator.createProcessor({ supportedCatalogIds: [catalog.id] }, new DirectJsonFormatFactory()),
};

const outFile = join(import.meta.dirname, "samples", `${run}.jsonl`);
const done = new Set(
  existsSync(outFile)
    ? readFileSync(outFile, "utf8")
        .split("\n")
        .filter(Boolean)
        .map((line) => (JSON.parse(line) as Sample).id)
    : [],
);

const client = budgetedClient(LABEL);
const jobs = INPUTS.filter((input) => inputIds.length === 0 || inputIds.includes(input.id)).flatMap((input) =>
  formats.map((format) => ({ input, format, id: `${run}--${input.id}--${format}` })),
);

let emDashes = 0;

async function runJob(job: (typeof jobs)[number]) {
  if (done.has(job.id)) return;
  const spent = spikeSpend();
  if (spent >= BUDGET_USD) throw new Error(`a2ui-spike budget reached: $${spent.toFixed(4)}`);
  const processor = processors[job.format];
  const result = await client.chat({
    model,
    messages: [
      {
        role: "system",
        content: systemPrompt(job.input.surface, catalogKind, processor.promptSnippet) + (idRule ? `\n\n${ID_RULE}` : ""),
      },
      { role: "user", content: job.input.text },
    ],
    maxTokens: 8000,
    reasoningEffort: "low",
  });
  let messages: unknown[] = [];
  let parseError: string | undefined;
  try {
    messages = processor.parseResponse(result.content).flatMap((part) => (part.type === "a2ui" ? part.a2ui : []));
    if (messages.length === 0) parseError = "no A2UI block in the response";
  } catch (error) {
    parseError = error instanceof Error ? `${error.name}: ${error.message}` : String(error);
  }
  const sample: Sample & { structure: ReturnType<typeof analyse> } = {
    id: job.id,
    surface: job.input.surface,
    format: job.format,
    catalog: catalogKind,
    model,
    inputId: job.input.id,
    raw: result.content,
    valid: parseError === undefined,
    parseError,
    messages,
    usage: result.usage,
    latencyMs: Math.round(result.latencyMs),
    finishReason: result.finishReason,
    structure: analyse(job.input.surface, job.input.id, messages),
  };
  const line = JSON.stringify(sample);
  emDashes += (line.match(EM_DASH) ?? []).length;
  appendFileSync(outFile, line.replace(EM_DASH, "-") + "\n");
  console.log(
    job.id,
    sample.valid ? "valid" : `INVALID ${parseError?.slice(0, 200)}`,
    `out=${result.usage.completionTokens}`,
    `$${result.usage.costUsd.toFixed(4)}`,
    `${sample.latencyMs}ms`,
    result.finishReason,
  );
}

const queue = [...jobs];
await Promise.all(
  Array.from({ length: concurrency }, async () => {
    while (queue.length) {
      const job = queue.shift()!;
      try {
        await runJob(job);
      } catch (error) {
        console.error(job.id, "FAILED", error instanceof Error ? error.message : error);
        if (String(error).includes("budget")) queue.length = 0;
      }
    }
  }),
);
console.log(`em dashes replaced: ${emDashes}; a2ui-spike spend so far: $${spikeSpend().toFixed(4)}`);
