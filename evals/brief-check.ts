import { writeFileSync } from "node:fs";
import { parseArgs } from "node:util";
import { z } from "zod/v4";
import golden from "./golden/briefs.json" with { type: "json" };
import { budgetedClient, spentUsd } from "./lib/budget";
import { mean, quadraticWeightedKappa } from "./lib/metrics";
import { analyseRole, type ExtractionStrategy } from "../src/lib/brief/analyse";
import { toJsonSchema, type Standing } from "../src/lib/brief/schema";
import { APP_MODEL } from "../src/lib/llm/models";

const { values } = parseArgs({
  options: {
    runs: { type: "string", default: "3" },
    strategies: { type: "string", default: "single,two_step" },
    items: { type: "string" },
  },
});

const client = budgetedClient("brief-check");
const strategies = values.strategies.split(",") as ExtractionStrategy[];
const runs = Number(values.runs);
const items = values.items ? golden.filter((g) => values.items!.split(",").includes(g.id)) : golden;
const ORDER: Record<Standing, number> = { not_shown: 1, partial: 2, shown: 3 };

const Alignment = z.object({ matches: z.array(z.object({ predicted: z.number().int(), golden: z.string().nullable() })) });
const alignmentSchema = toJsonSchema(Alignment);

async function align(labels: Array<{ key: string; skill: string }>, predicted: Array<{ skill: string; adSays: string }>) {
  const result = await client.chat({
    model: APP_MODEL,
    reasoningEffort: "minimal",
    maxTokens: 1500,
    messages: [
      {
        role: "system",
        content:
          "Match each predicted job requirement to the reference requirement that means the same skill, or null if none does. Use each reference key at most once; when two predicted items fit one key, match the closer one and set the other to null.",
      },
      {
        role: "user",
        content: `Reference:\n${labels.map((l) => `${l.key}: ${l.skill}`).join("\n")}\n\nPredicted:\n${predicted.map((p, i) => `${i}: ${p.skill} (${p.adSays})`).join("\n")}`,
      },
    ],
    responseFormat: { type: "json_schema", json_schema: { name: "alignment", strict: true, schema: alignmentSchema } },
  });
  const keys = new Set(labels.map((l) => l.key));
  const used = new Set<string>();
  const map = new Map<number, string>();
  for (const m of Alignment.parse(JSON.parse(result.content)).matches) {
    if (m.golden && keys.has(m.golden) && !used.has(m.golden) && m.predicted >= 0 && m.predicted < predicted.length) {
      used.add(m.golden);
      map.set(m.predicted, m.golden);
    }
  }
  return map;
}

const jobs = strategies.flatMap((strategy) => Array.from({ length: runs }, (_, run) => items.map((item) => ({ strategy, run, item }))).flat());
const rows = await Promise.all(
  jobs.map(async ({ strategy, run, item }) => {
    const result = await analyseRole(client, { job: item.job, cv: item.cv }, strategy);
    const reqs = result.brief.requirements;
    const map = await align(item.labels, reqs);
    const pairs = [...map.entries()].map(([i, key]) => {
      const label = item.labels.find((l) => l.key === key)!.verdict as Standing;
      return { key, skill: reqs[i].skill, golden: label, raw: result.raw[i]?.verdict ?? null, final: reqs[i].cv!.verdict, evidence: reqs[i].cv!.evidence };
    });
    return { strategy, run, id: item.id, labels: item.labels.length, predicted: reqs.length, pairs, stats: result.stats, costUsd: result.costUsd, latencyMs: result.latencyMs };
  }),
);

const summary = Object.fromEntries(
  strategies.map((strategy) => {
    const list = rows.filter((r) => r.strategy === strategy);
    const pairs = list.flatMap((r) => r.pairs);
    const stats = list.reduce((s, r) => ({ quotes: s.quotes + r.stats.quotes, invented: s.invented + r.stats.invented, downgraded: s.downgraded + r.stats.downgraded, unmatched: s.unmatched + r.stats.unmatched }), { quotes: 0, invented: 0, downgraded: 0, unmatched: 0 });
    const goldenNot = pairs.filter((p) => p.golden === "not_shown");
    const goldenSome = pairs.filter((p) => p.golden !== "not_shown");
    return [
      strategy,
      {
        analyses: list.length,
        coverage: `${pairs.length}/${list.reduce((s, r) => s + r.labels, 0)}`,
        exact: `${pairs.filter((p) => p.final === p.golden).length}/${pairs.length}`,
        kappa: Number(quadraticWeightedKappa(pairs.map((p) => ({ predicted: ORDER[p.final], expected: ORDER[p.golden] })), 1, 3).toFixed(3)),
        rawExact: `${pairs.filter((p) => p.raw === p.golden).length}/${pairs.length}`,
        claimNotEarned: `${goldenNot.filter((p) => p.final !== "not_shown").length}/${goldenNot.length}`,
        overclaimShownForPartial: `${pairs.filter((p) => p.golden === "partial" && p.final === "shown").length}/${pairs.filter((p) => p.golden === "partial").length}`,
        missedEvidence: `${goldenSome.filter((p) => p.final === "not_shown").length}/${goldenSome.length}`,
        inventedQuotes: `${stats.invented}/${stats.quotes}`,
        downgraded: stats.downgraded,
        unmatched: stats.unmatched,
        meanCostUsd: Number(mean(list.map((r) => r.costUsd)).toFixed(5)),
        meanLatencyMs: Math.round(mean(list.map((r) => r.latencyMs))),
      },
    ];
  }),
);

const disagreements = rows.flatMap((r) => r.pairs.filter((p) => p.final !== p.golden).map((p) => ({ strategy: r.strategy, run: r.run, id: r.id, ...p })));
writeFileSync("evals/results/brief-check.json", JSON.stringify({ at: new Date().toISOString(), runs, summary, disagreements, rows }, null, 2));
console.log(JSON.stringify({ summary, spentUsd: spentUsd() }, null, 2));
